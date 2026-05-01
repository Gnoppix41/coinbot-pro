# setup.ps1 - Windows PowerShell kurulum betiği
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Üçgen Arbitraj Botu Kurulumu" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Node.js kontrolü
Write-Host "1. Node.js kontrol ediliyor..." -ForegroundColor Yellow
try {
    $nodeVersion = node -v
    Write-Host "   Node.js $nodeVersion bulundu." -ForegroundColor Green
} catch {
    Write-Host "   HATA: Node.js bulunamadı. Lütfen Node.js v18 veya üzerini kurun." -ForegroundColor Red
    exit 1
}

# npm kontrolü
Write-Host "2. npm kontrol ediliyor..." -ForegroundColor Yellow
try {
    $npmVersion = npm -v
    Write-Host "   npm $npmVersion bulundu." -ForegroundColor Green
} catch {
    Write-Host "   HATA: npm bulunamadı." -ForegroundColor Red
    exit 1
}

# Docker kontrolü (opsiyonel, PostgreSQL için)
Write-Host "3. Docker kontrol ediliyor (opsiyonel)..." -ForegroundColor Yellow
try {
    docker --version | Out-Null
    Write-Host "   Docker bulundu. PostgreSQL container kullanılacak." -ForegroundColor Green
    $useDocker = $true
} catch {
    Write-Host "   UYARI: Docker bulunamadı. PostgreSQL'i manuel kurmanız gerekebilir." -ForegroundColor Yellow
    $useDocker = $false
}

# .env dosyası oluştur
Write-Host "4. Ortam değişkenleri (.env) oluşturuluyor..." -ForegroundColor Yellow
if (Test-Path ".env") {
    Write-Host "   .env dosyası zaten var. Değiştirmek isterseniz el ile düzenleyin." -ForegroundColor Yellow
} else {
    Write-Host "   Lütfen Binance API bilgilerinizi girin:" -ForegroundColor Cyan
    $apiKey = Read-Host "   Binance API Key"
    $apiSecret = Read-Host -AsSecureString "   Binance API Secret"
    $plainSecret = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto([System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($apiSecret))
    Write-Host "   Telegram bildirimleri için opsiyonel bilgiler (boş bırakabilirsiniz):" -ForegroundColor Cyan
    $telegramToken = Read-Host "   Telegram Bot Token"
    $telegramChatId = Read-Host "   Telegram Chat ID"
    Write-Host "   Veritabanı ayarları (varsayılan değerleri kullanmak için Enter'a basın):" -ForegroundColor Cyan
    $dbPassword = Read-Host "   PostgreSQL şifresi [varsayılan: postgres]"
    if ($dbPassword -eq "") { $dbPassword = "postgres" }

    @"
BINANCE_API_KEY=$apiKey
BINANCE_API_SECRET=$plainSecret
TRADE_MODE=TESTNET
MAX_TRADE_AMOUNT_USDT=10
MIN_PROFIT_RATIO=0.0005
SYMBOL_COUNT=150
TELEGRAM_BOT_TOKEN=$telegramToken
TELEGRAM_CHAT_ID=$telegramChatId
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=$dbPassword
DB_NAME=arbitrage_bot
DB_SYNC=true
DB_LOGGING=false
"@ | Out-File -FilePath ".env" -Encoding utf8
    Write-Host "   .env dosyası oluşturuldu." -ForegroundColor Green
}

# Bağımlılıkları yükle
Write-Host "5. npm bağımlılıkları yükleniyor..." -ForegroundColor Yellow
npm install

# PostgreSQL container'ını başlat (Docker varsa)
if ($useDocker) {
    Write-Host "6. PostgreSQL Docker container başlatılıyor..." -ForegroundColor Yellow
    $dbPassword = (Get-Content .env | Select-String 'DB_PASSWORD=') -replace 'DB_PASSWORD=',''
    docker run --name arbitrage-postgres -e POSTGRES_PASSWORD=$dbPassword -e POSTGRES_DB=arbitrage_bot -p 5432:5432 -d postgres:15
    if ($LASTEXITCODE -ne 0) {
        Write-Host "   Container zaten çalışıyor olabilir. Başlatmayı deniyorum..." -ForegroundColor Yellow
        docker start arbitrage-postgres
    }
    Write-Host "   PostgreSQL container hazır." -ForegroundColor Green
} else {
    Write-Host "6. Docker bulunamadığı için PostgreSQL container başlatılamadı. Lütfen manuel olarak PostgreSQL kurun ve .env ayarlarını yapın." -ForegroundColor Red
}

# Migration'ları çalıştır
Write-Host "7. Veritabanı migration'ları çalıştırılıyor..." -ForegroundColor Yellow
npm run migration:run
if ($LASTEXITCODE -ne 0) {
    Write-Host "   Migration hatası alındı. Tablolar otomatik oluşturulacak (DB_SYNC=true)." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Kurulum tamamlandı!" -ForegroundColor Green
Write-Host "   Botu başlatmak için: npm run dev" -ForegroundColor Cyan
Write-Host "   Dashboard: http://localhost:3000" -ForegroundColor Cyan
Write-Host "   Prometheus: http://localhost:9090" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan