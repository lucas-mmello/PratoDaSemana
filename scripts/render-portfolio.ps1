param([string]$EdgePath = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$source = Join-Path $root 'docs/portfolio/apresentacao.html'
$destination = Join-Path $root 'docs/portfolio/prato-da-semana-apresentacao.pdf'
$temporary = Join-Path ([System.IO.Path]::GetTempPath()) ('prato-portfolio-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $temporary | Out-Null
$output = Join-Path $temporary 'apresentacao.pdf'
$profile = Join-Path $temporary 'profile'
$url = ([System.Uri]$source).AbsoluteUri
$arguments = @('--headless=new', '--disable-gpu', '--no-first-run', "--user-data-dir=`"$profile`"", '--no-pdf-header-footer', "--print-to-pdf=`"$output`"", $url)
$process = Start-Process -FilePath $EdgePath -ArgumentList $arguments -WindowStyle Hidden -Wait -PassThru
if ($process.ExitCode -ne 0 -or -not (Test-Path -LiteralPath $output)) { throw 'Falha ao renderizar o PDF.' }
Move-Item -LiteralPath $output -Destination $destination -Force
Write-Output "PDF gerado em $destination"
