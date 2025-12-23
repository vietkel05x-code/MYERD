@echo off
echo Running database migrations...
echo.
echo Please enter your PostgreSQL password when prompted
echo.

psql -h localhost -U postgres -d cuahang -f "D:\cuahang\database\MIGRATION_RUN_THIS.sql"

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ✅ Migration completed successfully!
) else (
    echo.
    echo ❌ Migration failed. Please check the error above.
)

pause
