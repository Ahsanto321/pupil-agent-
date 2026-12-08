@echo off
echo Testing banner function
call :banner "TEST"
echo Done
pause
exit /b 0

:banner
echo.
echo.
echo        ____  _   _ ____ ___ _
echo       ^|  _ \^| ^| ^| ^|  _ \_ _^| ^|
echo       ^| ^|_) ^| ^| ^| ^| ^|_) ^| ^|^| ^|
echo       ^|  __/^| ^|_^| ^|  __/^| ^|^| ^|___
echo       ^|_^|    \___/^|_^|  ^|___^|_____|
echo.
echo       P U P I L   A G E N T
echo       YOUR LOCAL AI WORKSPACE
echo.
echo  ------------------------------------------------------------
echo       %~1
echo  ------------------------------------------------------------
exit /b 0