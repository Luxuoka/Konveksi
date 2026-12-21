@echo off
title KonveksiPro - Laravel + MariaDB
echo ============================================
echo   Menjalankan MariaDB & Server KonveksiPro
echo ============================================

set "MARIADBD=C:\Program Files\MariaDB 13.1\bin\mariadbd.exe"
set "MARIADB_INI=C:\Program Files\MariaDB 13.1\data\my.ini"
set "PHP=C:\Users\putra\AppData\Local\Microsoft\WinGet\Packages\PHP.PHP.8.4_Microsoft.Winget.Source_8wekyb3d8bbwe\php.exe"

tasklist /FI "IMAGENAME eq mariadbd.exe" 2>NUL | find /I "mariadbd.exe" >NUL
if errorlevel 1 (
    echo [1/2] Menyalakan MariaDB di port 3306...
    start "MariaDB Server" /MIN "%MARIADBD%" --defaults-file="%MARIADB_INI%" --console
    timeout /t 3 /nobreak >NUL
) else (
    echo [1/2] MariaDB sudah berjalan.
)

echo [2/2] Menyalakan Laravel di http://127.0.0.1:8000 ...
echo Login Admin Default: admin@konveksi.local / password
start "" http://127.0.0.1:8000
"%PHP%" artisan serve --host=127.0.0.1 --port=8000
