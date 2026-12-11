# Nirapod Parking — Interactive Frontend Demo (`nirapodparking.com`)

A zero-build, static interactive frontend prototype for **Nirapod Parking**, a residential parking sharing web platform built for urban areas in Bangladesh (Dhaka & Chattogram).

## Key Features Demonstrated
- **Public Homepage & Guest Browse Mode:** Explore live Dhaka parking spots on an interactive clustered map before creating an account.
- **Clustered Map & Proximity Search:** Leaflet.js + OpenStreetMap with MarkerCluster grouping for multi-flat apartment buildings, `Find Near Me` proximity sorting, Area filter, and Car/Motorcycle toggles.
- **Booking & 3-Second Digital Gate Pass:** Schedule reservations (Hourly, Daily, Overnight, Monthly) with conflict detection, dedicated **My Bookings** dashboard, downloadable PNG Pass, and print-ready **Digital Gate Pass** featuring a bold vehicle plate for building **Security Guards**.
- **Unified Account & 3-Point Host KYC Tracker:** New accounts start as **Vehicle Owners** and can apply to become a **Parking Spot Owner** using a live 3-step verification tracker with locked host tools until **Admin** approval.
- **Admin Verification Portal:** Review National ID, Holding Tax/Allotment Slip, and Garage Pillar Photo side-by-side to approve or reject hosts.

## Demo Login Accounts
- **Dual-Role User (Vehicle Owner + Verified Parking Spot Owner):** `tanvir@nirapodparking.com` / `User@123`
- **Admin (KYC Verification Portal):** `admin@nirapodparking.com` / `Admin@123`

## Cloudflare Pages Deployment (Static / Zero Build)
1. Push this repository to GitHub (`main` branch).
2. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**, select this repository.
3. Use these build settings:
   - **Framework preset:** `None`
   - **Build command:** *(leave empty)*
   - **Build output directory:** `/`
4. After deployment, open **Custom domains** and connect `nirapodparking.com` (and optionally `www.nirapodparking.com`).

## Author
**S M Nahid Hasan**  
Department of Computer Science and Engineering, Daffodil International University  
Portfolio: [smnahidhasan.com](https://smnahidhasan.com) • GitHub: [@DevNahidHasan](https://github.com/DevNahidHasan)
