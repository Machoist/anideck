param(
    [string]$OutputDirectory
)

$ErrorActionPreference = 'Stop'
$required = @(
    'ANIDECK_SIGNING_ENDPOINT',
    'ANIDECK_SIGNING_ACCOUNT',
    'ANIDECK_SIGNING_PROFILE',
    'AZURE_TENANT_ID',
    'AZURE_CLIENT_ID'
)
$missing = @($required | Where-Object { [string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($_)) })
if ($missing.Count) {
    throw "Missing signing environment variables: $($missing -join ', ')"
}
if (!$env:AZURE_CLIENT_SECRET -and !$env:AZURE_CLIENT_CERTIFICATE_PATH) {
    throw 'Configure the Entra signing identity with a client secret or certificate.'
}
if ($env:ANIDECK_SIGNING_ENDPOINT -notmatch '^https://[a-z0-9-]+\.codesigning\.azure\.net/?$') {
    throw 'Use the HTTPS regional endpoint from the Azure Artifact Signing account.'
}
if ($env:ANIDECK_SIGNING_ACCOUNT -notmatch '^[a-z0-9-]+$' -or
    $env:ANIDECK_SIGNING_PROFILE -notmatch '^[a-z0-9-]+$') {
    throw 'Use the Azure signing account and certificate profile resource names.'
}

$repo = Split-Path $PSScriptRoot -Parent
if (!$OutputDirectory) {
    $OutputDirectory = Join-Path $repo ('dist/signed-windows-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
}
$output = [IO.Path]::GetFullPath($OutputDirectory)
if (Test-Path -LiteralPath $output) {
    throw 'Choose a new output directory so signature checks only inspect this build.'
}
$endpoint = $env:ANIDECK_SIGNING_ENDPOINT.TrimEnd('/')
$buildArgs = @(
    "--config.directories.output=$output",
    '--config.forceCodeSigning=true',
    "--config.win.azureSignOptions.endpoint=$endpoint",
    "--config.win.azureSignOptions.codeSigningAccountName=$env:ANIDECK_SIGNING_ACCOUNT",
    "--config.win.azureSignOptions.certificateProfileName=$env:ANIDECK_SIGNING_PROFILE",
    '--config.win.azureSignOptions.TimestampRfc3161=http://timestamp.acs.microsoft.com',
    '--config.win.azureSignOptions.TimestampDigest=SHA256'
)

Push-Location $repo
try {
    & npm.cmd run dist:win -- @buildArgs
    if ($LASTEXITCODE) { throw "Windows build failed with exit code $LASTEXITCODE." }

    $installers = @(Get-ChildItem -LiteralPath $output -Filter 'AniDeck-Setup-*.exe' -File)
    if ($installers.Count -ne 1) { throw 'Expected exactly one Windows installer.' }
    $files = @((Join-Path $output 'win-unpacked/AniDeck.exe'), $installers[0].FullName)
    foreach ($file in $files) {
        $signature = Get-AuthenticodeSignature -LiteralPath $file
        if ($signature.Status -ne 'Valid' -or !$signature.TimeStamperCertificate) {
            throw "Windows could not verify a timestamped signature for $file."
        }
        Write-Output "$file signed by $($signature.SignerCertificate.Subject)"
    }
} finally {
    Pop-Location
}
