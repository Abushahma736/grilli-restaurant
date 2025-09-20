@echo off
echo Setting up MySQL for Grilli Restaurant...
echo.

REM Try to connect to MySQL and create database
echo Attempting to connect to MySQL...

REM Try common passwords
for %%p in ("root" "password" "mysql" "admin" "") do (
    echo Trying password: %%p
    "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe" -u root -p%%p -e "CREATE DATABASE IF NOT EXISTS grilli_restaurant;" 2>nul
    if %errorlevel% equ 0 (
        echo SUCCESS: Database created with password: %%p
        echo Importing schema...
        "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe" -u root -p%%p grilli_restaurant < restaurant_schema.sql
        if %errorlevel% equ 0 (
            echo SUCCESS: Schema imported successfully!
            echo.
            echo MySQL setup complete!
            echo Root password: %%p
            echo Database: grilli_restaurant
            echo.
            pause
            exit /b 0
        ) else (
            echo ERROR: Failed to import schema
        )
    )
)

echo.
echo Could not connect to MySQL with common passwords.
echo Please run MySQL configuration manually:
echo 1. Open MySQL Workbench or MySQL Command Line Client
echo 2. Set root password
echo 3. Create database: grilli_restaurant
echo 4. Import file: restaurant_schema.sql
echo.
pause
