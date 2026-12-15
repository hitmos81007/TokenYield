param([string]$Image = 'postgres:17-alpine')

$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$repository = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$container = (docker run --pull never --rm --detach --network none --env POSTGRES_HOST_AUTH_METHOD=trust $Image).Trim()
if ($container -notmatch '^[a-f0-9]{64}$') { throw 'Could not identify the disposable PostgreSQL container.' }

try {
    foreach ($attempt in 1..40) {
        try {
            docker exec $container pg_isready -q -U postgres
            break
        } catch { if ($attempt -eq 40) { throw } }
        Start-Sleep -Milliseconds 500
    }
    docker exec $container psql -U postgres -Atc 'select version()'
    docker exec $container psql -U postgres -v ON_ERROR_STOP=1 -c 'create role anon; create role authenticated; create role service_role;'
    Get-ChildItem -LiteralPath (Join-Path $repository 'supabase/migrations') -Filter '*.sql' | Sort-Object Name | ForEach-Object {
        Get-Content -Raw -LiteralPath $_.FullName | docker exec -i $container psql -U postgres -q -v ON_ERROR_STOP=1
    }

    $publications = 1..28 | ForEach-Object -Parallel {
        $key = [Guid]::NewGuid()
        $slug = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(18)).Replace('+', '-').Replace('/', '_')
        $query = "select publish_report('$key',repeat('a',64),'$slug',jsonb_build_object('schemaVersion',1,'catalogVersion','test','qualityVersion','test','savings','1000.01'),repeat('b',64))->>'status'"
        docker exec $using:container psql -U postgres -At -v ON_ERROR_STOP=1 -c $query
        if ($LASTEXITCODE -ne 0) { throw 'Concurrent publication failed.' }
    } -ThrottleLimit 12
    $ok = @($publications | Where-Object { $_ -eq 'ok' }).Count
    $limited = @($publications | Where-Object { $_ -eq 'limited' }).Count
    if ($ok -ne 20 -or $limited -ne 8) { throw "Unexpected publication outcomes: $ok allowed, $limited denied." }
    Write-Output "Publications: $ok allowed, $limited denied across 28 connections."

    $slug = (docker exec $container psql -U postgres -At -c 'select min(slug) from public.reports').Trim()
    $leadOutcomes = 1..30 | ForEach-Object -Parallel {
        $key = [Guid]::NewGuid()
        $subject = $_.ToString('x64')
        $query = "select create_report_lead('$key',repeat('a',64),'$using:slug','fixture-$_@example.org',null,null,null,'report_email','$subject','$subject',true)->>'status'"
        docker exec $using:container psql -U postgres -At -v ON_ERROR_STOP=1 -c $query
        if ($LASTEXITCODE -ne 0) { throw 'Concurrent delivery claim failed.' }
    } -ThrottleLimit 12
    $send = @($leadOutcomes | Where-Object { $_ -eq 'send' }).Count
    $rejected = @($leadOutcomes | Where-Object { $_ -eq 'limited' }).Count
    if ($send -ne 25 -or $rejected -ne 5) { throw "Unexpected delivery outcomes: $send allowed, $rejected denied." }
    Write-Output "Email claims: $send allowed, $rejected denied across 30 connections."
} finally {
    docker stop $container | Out-Null
}
