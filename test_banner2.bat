@echo off
echo Testing banner function
call :banner "TEST"
echo Done
pause
exit /b 0

:banner
echo.
echo.
echo Banner works
echo %~1
exit /b 0