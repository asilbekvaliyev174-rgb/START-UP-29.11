@echo off
REM Windows Ishchi Stoliga (Desktop) "START" yorlig'ini yaratadi
powershell -NoProfile -Command "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut([Environment]::GetFolderPath('Desktop') + '\START.lnk'); $s.TargetPath = 'msedge.exe'; $s.Arguments = '--app=https://meningstartupim.vercel.app'; $s.Description = 'START — TERRA-MIND AI (AGRO-OS)'; $s.Save()"
echo Ishchi stolga (Desktop) "START" yorlig'i yaratildi!
pause
