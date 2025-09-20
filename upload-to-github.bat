@echo off
echo ========================================
echo    Grilli Restaurant - GitHub Upload
echo ========================================
echo.

echo Step 1: Creating GitHub repository...
echo Please follow these steps:
echo.
echo 1. Open your browser and go to: https://github.com/new
echo 2. Repository name: grilli-restaurant
echo 3. Description: Full Stack Restaurant Management System with Node.js, Express.js, MySQL and Modern Frontend
echo 4. Make it Public
echo 5. DO NOT check any boxes (README, .gitignore, license)
echo 6. Click "Create repository"
echo.
echo After creating the repository, press any key to continue...
pause

echo.
echo Step 2: Pushing to GitHub...
git push -u origin main

echo.
echo ========================================
echo    Upload Complete!
echo ========================================
echo.
echo Your repository should now be available at:
echo https://github.com/Abushahma736/grilli-restaurant
echo.
pause
