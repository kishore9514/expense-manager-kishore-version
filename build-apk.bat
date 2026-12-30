@echo off
setlocal
cd /d "%~dp0"

echo ==========================================
echo Expense Manager - Android 17 APK Builder
echo ==========================================

where node >nul 2>&1
if errorlevel 1 goto :missing_node
where npm >nul 2>&1
if errorlevel 1 goto :missing_node
where java >nul 2>&1
if errorlevel 1 goto :missing_java

if not defined ANDROID_HOME goto :missing_sdk

if not exist "%ANDROID_HOME%\platforms\android-37\android.jar" (
    echo ERROR: Android SDK Platform 37 is not installed.
    goto :fail
)

echo.
echo [1/4] Installing dependencies...
call npm ci --ignore-scripts
if errorlevel 1 goto :fail

echo.
echo [2/4] Building web assets...
call npm run build
if errorlevel 1 goto :fail

echo.
echo [3/4] Synchronizing Capacitor...
call npx cap sync android
if errorlevel 1 goto :fail

echo.
echo [4/4] Building Android APK...
pushd android
call gradlew.bat assembleDebug
set BUILD_RESULT=%ERRORLEVEL%
popd

if not "%BUILD_RESULT%"=="0" goto :fail

set "APK=%~dp0android\app\build\outputs\apk\debug\app-debug.apk"

echo.
echo ==========================================
echo BUILD SUCCESSFUL
echo ==========================================
if exist "%APK%" (
    echo APK: "%APK%"
    explorer.exe /select,"%APK%"
    exit /b 0
)

echo ERROR: Build completed but APK was not found.
goto :fail

:missing_node
echo ERROR: Install Node.js LTS first and reopen Command Prompt.
goto :fail

:missing_java
echo ERROR: Install JDK 21 first and configure PATH.
goto :fail

:missing_sdk
echo ERROR: Set ANDROID_HOME to your Android SDK folder.
goto :fail

:fail
echo.
echo BUILD FAILED. Review the error messages above.
pause
exit /b 1
