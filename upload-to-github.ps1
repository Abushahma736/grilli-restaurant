# Grilli Restaurant - GitHub Upload Script
Write-Host "========================================" -ForegroundColor Green
Write-Host "    Grilli Restaurant - GitHub Upload" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""

Write-Host "Step 1: Opening GitHub repository creation page..." -ForegroundColor Yellow
Start-Process "https://github.com/new"

Write-Host ""
Write-Host "Please follow these steps:" -ForegroundColor Cyan
Write-Host "1. Repository name: grilli-restaurant" -ForegroundColor White
Write-Host "2. Description: Full Stack Restaurant Management System with Node.js, Express.js, MySQL and Modern Frontend" -ForegroundColor White
Write-Host "3. Make it Public" -ForegroundColor White
Write-Host "4. DO NOT check any boxes (README, .gitignore, license)" -ForegroundColor White
Write-Host "5. Click 'Create repository'" -ForegroundColor White
Write-Host ""

Read-Host "After creating the repository, press Enter to continue"

Write-Host ""
Write-Host "Step 2: Pushing to GitHub..." -ForegroundColor Yellow

try {
    git push -u origin main
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "    Upload Complete!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "Your repository is now available at:" -ForegroundColor Cyan
    Write-Host "https://github.com/Abushahma736/grilli-restaurant" -ForegroundColor Blue
    Write-Host ""
    Start-Process "https://github.com/Abushahma736/grilli-restaurant"
} catch {
    Write-Host "Error: " $_.Exception.Message -ForegroundColor Red
    Write-Host "Please check your repository URL and try again." -ForegroundColor Red
}

Read-Host "Press Enter to exit"
