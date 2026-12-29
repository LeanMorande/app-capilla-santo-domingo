Write-Output '--- Archivos .MP3 (mayusculas) ---'
$mayus = Get-ChildItem 'public/sounds' -File | Where-Object { $_.Extension -ceq '.MP3' }
if ($mayus) { $mayus | ForEach-Object { Write-Output $_.Name } } else { Write-Output '(ninguno)' }

Write-Output ''
Write-Output '--- Audios del Camino de Jesus ---'
$required = @('j1_angel.mp3','canto_trinidad.mp3','j3_angel.mp3','j4_canto.mp3','j5_jesus.mp3','j6_canto.mp3','j7_jesus.mp3','j8_canto.mp3','j9_angel.mp3','padre_nuestro_ave_gloria.mp3','j11_angel.mp3','j12_canto.mp3')
foreach ($f in $required) {
  if (Test-Path -LiteralPath (Join-Path 'public/sounds' $f)) { Write-Output ("OK    " + $f) } else { Write-Output ("FALTA " + $f) }
}
