# 🚀 OVH Cloud / VPS Deployment Guide (Metaverse Educational Project)

Is guide mein step-by-step bataya gaya hai ki project ko **OVH Ubuntu VPS** par kaise deploy karna hai.

---

## 📌 Important Pre-requisites (Zaroori Baatein)

> [!WARNING]
> **Microphone & Voice Input HTTPS ke bina nahi chalega!**  
> Chrome aur baaki modern browsers **HTTP** par microphone access block kar dete hain. OVH par deploy karne ke baad domain par **SSL certificate (HTTPS)** lagana zaroori hai.

> [!IMPORTANT]
> **MongoDB Atlas Network Access**:  
> Apne OVH server ka Public IP address **MongoDB Atlas** mein jakar `Network Access -> Add IP Address` mein add karein (ya testing ke liye `0.0.0.0/0` allow karein).

---

## Step 1: OVH Server par Node.js, PM2 & Nginx Install Karna

Apne OVH server par SSH se login karein aur ye commands chalayein:

```bash
# System updates
sudo apt update && sudo apt upgrade -y

# Install Git & Curl
sudo apt install -y curl git nginx

# Install Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verify versions
node -v   # v20.x.x hona chahiye
npm -v

# Install PM2 globally
sudo npm install -g pm2
```

---

## Step 2: Project Clone & Dependencies Install Karna

```bash
# Web directory mein jayein
cd /var/www

# Project clone karein (Sir ka diya hua GitHub repo URL dalein)
sudo git clone <GITHUB_REPO_URL> metaverse
cd metaverse

# Permissions set karein
sudo chown -R $USER:$USER /var/www/metaverse

# Root & Frontend dependencies
npm install

# Backend dependencies
cd backend
npm install
cd ..
```

---

## Step 3: Backend `.env` File Banana

Server par `backend/.env` file banayein:

```bash
nano backend/.env
```

Is file mein ye content paste karein (Ctrl + O dabakar Enter, fir Ctrl + X se save karein):

```env
MONGO_URI=mongodb+srv://ananya:Ananya%4024@cluster0.fc2jsu2.mongodb.net/?appName=Cluster0
JWT_SECRET=metaverse_tfg_secret_key_2026
PORT=5001
NODE_ENV=production

# Groq API Key (LLM & STT) - Paste your active Groq key here
GROQ_API_KEY=your_groq_api_key_here
GROQ_STT_KEY=your_groq_api_key_here
MODULE_API_KEY=your_groq_api_key_here
CAREER_COACH_KEY=your_groq_api_key_here
```

---

## Step 4: Frontend Production Build Generate Karna

```bash
cd /var/www/metaverse
npm run build
```
*(Yeh command React frontend + Unity WebGL + VGuard assets ko compile karke `dist/` folder mein ready kar degi).*

---

## Step 5: PM2 ke Sath Backend Start Karna

```bash
cd /var/www/metaverse

# Start application
NODE_ENV=production pm2 start backend/server.js --name "metaverse-app"

# Startup script configure karein taaki server reboot hone par bhi app chalu rahe
pm2 save
pm2 startup
# (Terminal par jo 'sudo env PATH=...' command aayegi, use copy-paste karke chala dein)
```

Useful PM2 Commands:
- `pm2 status` - Check status
- `pm2 logs metaverse-app` - Live logs dekhne ke liye
- `pm2 restart metaverse-app` - Server restart karne ke liye

---

## Step 6: Nginx Reverse Proxy Setup

Nginx configuration file banayein:

```bash
sudo nano /etc/nginx/sites-available/metaverse
```

Niche diya gaya configuration paste karein (Apna domain ya server IP replace karein):

```nginx
server {
    listen 80;
    server_name your-domain.com www.your-domain.com; # (Ya OVH server ki IP)

    client_max_body_size 100M;

    location / {
        proxy_pass http://127.0.0.1:5001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable karein aur Nginx restart karein:

```bash
sudo ln -s /etc/nginx/sites-available/metaverse /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx
```

---

## Step 7: Free SSL Certificate (HTTPS) Install Karna

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

Certbot automatically HTTPS configure kar dega aur certificate auto-renew karega.

---

## 🎯 Verification Checklist

1. **Website Opening**: `https://your-domain.com/` par main portal khulega.
2. **V-Guard Assistant**: `https://your-domain.com/vguard/` par 3D Avatar khulega.
3. **Microphone**: Mic button click karne par browser microphone permission mangega aur audio transmit hogi.
4. **Tamil/Hindi TTS**: Avatar voice response bolega bina kisi rukawat ke.
