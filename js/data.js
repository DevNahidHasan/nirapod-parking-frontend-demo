// Nirapod Parking - Realistic Dhaka Mock Data & Sample KYC Document Generators

(function () {
  function svgToDataUri(svg) {
    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg.trim());
  }

  function createSampleNidSvg(name, nidNo) {
    return svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" width="420" height="260" viewBox="0 0 420 260">
        <defs>
          <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f0fdf4"/>
            <stop offset="100%" stop-color="#e2e8f0"/>
          </linearGradient>
        </defs>
        <rect width="420" height="260" rx="14" fill="url(#bg)" stroke="#059669" stroke-width="2"/>
        <rect x="0" y="0" width="420" height="46" rx="14" fill="#065f46"/>
        <rect x="0" y="30" width="420" height="16" fill="#065f46"/>
        <circle cx="32" cy="23" r="11" fill="#dc2626"/>
        <text x="54" y="21" font-family="sans-serif" font-size="12" font-weight="700" fill="#ffffff">NATIONAL IDENTITY CARD (SAMPLE KYC)</text>
        <text x="54" y="36" font-family="sans-serif" font-size="9" fill="#a7f3d0">Verified Identity Document - Nirapod Parking</text>
        <rect x="20" y="66" width="92" height="112" rx="8" fill="#cbd5e1" stroke="#64748b"/>
        <circle cx="66" cy="106" r="22" fill="#64748b"/>
        <path d="M36 164 C36 140, 96 140, 96 164 Z" fill="#64748b"/>
        <text x="130" y="88" font-family="sans-serif" font-size="11" fill="#475569">Full Name</text>
        <text x="130" y="108" font-family="sans-serif" font-size="16" font-weight="700" fill="#0f172a">${name}</text>
        <text x="130" y="136" font-family="sans-serif" font-size="11" fill="#475569">NID Number</text>
        <text x="130" y="156" font-family="monospace" font-size="15" font-weight="700" fill="#059669">${nidNo}</text>
        <text x="130" y="184" font-family="sans-serif" font-size="11" fill="#475569">Verification Status</text>
        <rect x="130" y="192" width="145" height="24" rx="6" fill="#d1fae5"/>
        <text x="142" y="208" font-family="sans-serif" font-size="11" font-weight="700" fill="#065f46">SAMPLE VERIFIED ID</text>
        <text x="20" y="236" font-family="monospace" font-size="10" fill="#64748b">ID: BD-NID-${nidNo.slice(-4)} | DHAKA URBAN REGION</text>
      </svg>
    `);
  }

  function createSampleTaxSlipSvg(address, flatOwner) {
    return svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" width="420" height="260" viewBox="0 0 420 260">
        <rect width="420" height="260" rx="14" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>
        <rect x="0" y="0" width="420" height="44" rx="14" fill="#0f172a"/>
        <rect x="0" y="28" width="420" height="16" fill="#0f172a"/>
        <text x="20" y="27" font-family="sans-serif" font-size="13" font-weight="700" fill="#ffffff">HOLDING TAX / GARAGE ALLOTMENT SLIP</text>
        <text x="20" y="72" font-family="sans-serif" font-size="11" fill="#64748b">Allotted Flat / Garage Owner</text>
        <text x="20" y="92" font-family="sans-serif" font-size="15" font-weight="700" fill="#0f172a">${flatOwner}</text>
        <text x="20" y="122" font-family="sans-serif" font-size="11" fill="#64748b">Property &amp; Garage Address</text>
        <text x="20" y="142" font-family="sans-serif" font-size="13" font-weight="600" fill="#1e293b">${address}</text>
        <line x1="20" y1="164" x2="400" y2="164" stroke="#cbd5e1" stroke-dasharray="4 4"/>
        <text x="20" y="188" font-family="sans-serif" font-size="11" fill="#475569">Garage Rights: Exclusive Ground-Floor Covered Bay</text>
        <text x="20" y="208" font-family="sans-serif" font-size="11" fill="#475569">Fiscal Year: 2025-2026 | Paid &amp; Active Holding</text>
        <rect x="275" y="185" width="122" height="46" rx="8" fill="#ecfdf5" stroke="#059669" stroke-width="1.5"/>
        <text x="292" y="206" font-family="sans-serif" font-size="11" font-weight="700" fill="#059669">ALLOTMENT</text>
        <text x="296" y="222" font-family="sans-serif" font-size="11" font-weight="700" fill="#059669">VERIFIABLE</text>
      </svg>
    `);
  }

  function createSampleGaragePhotoSvg(bayLabel) {
    return svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" width="420" height="260" viewBox="0 0 420 260">
        <rect width="420" height="260" rx="14" fill="#1e293b"/>
        <rect x="16" y="16" width="388" height="228" rx="10" fill="#334155"/>
        <polygon points="16,244 95,155 325,155 404,244" fill="#475569"/>
        <line x1="120" y1="244" x2="155" y2="155" stroke="#facc15" stroke-width="5"/>
        <line x1="300" y1="244" x2="265" y2="155" stroke="#facc15" stroke-width="5"/>
        <rect x="168" y="42" width="84" height="122" rx="6" fill="#e2e8f0" stroke="#94a3b8" stroke-width="2"/>
        <rect x="178" y="66" width="64" height="42" rx="4" fill="#059669"/>
        <text x="210" y="92" text-anchor="middle" font-family="monospace" font-size="14" font-weight="800" fill="#ffffff">${bayLabel}</text>
        <rect x="28" y="28" width="110" height="24" rx="12" fill="#0f172a" opacity="0.85"/>
        <circle cx="42" cy="40" r="4" fill="#22c55e"/>
        <text x="52" y="44" font-family="sans-serif" font-size="10" font-weight="700" fill="#ffffff">CCTV &amp; COVERED</text>
        <text x="210" y="218" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="#f8fafc">Garage Pillar Photo (${bayLabel})</text>
      </svg>
    `);
  }

  function getTodayIsoDate() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  const AREA_COORDS = {
    Dhanmondi: { lat: 23.7465, lng: 90.3760 },
    Banani: { lat: 23.7937, lng: 90.4066 },
    Mirpur: { lat: 23.8069, lng: 90.3687 },
    Uttara: { lat: 23.8759, lng: 90.3795 },
    Motijheel: { lat: 23.7330, lng: 90.4172 }
  };

  const INITIAL_ACCOUNTS = [
    {
      id: 'admin-1',
      name: 'System Admin',
      email: 'admin@nirapodparking.com',
      password: 'Admin@123',
      phone: '+880 1700-000001',
      carPlate: '',
      bikePlate: '',
      accountType: 'ADMIN',
      isVerifiedHost: false,
      kycStatus: 'NONE'
    },
    {
      id: 'user-1',
      name: 'Tanvir Ahmed',
      email: 'tanvir@nirapodparking.com',
      password: 'User@123',
      phone: '+880 1711-234567',
      carPlate: 'DHAKA METRO-GA 12-3456',
      bikePlate: 'DHAKA METRO-LA 45-7890',
      accountType: 'USER',
      isVerifiedHost: true,
      kycStatus: 'APPROVED'
    }
  ];

  const DEFAULT_USER = INITIAL_ACCOUNTS[1];

  // Note: spot-1, spot-2, spot-3 intentionally share the exact same GPS coordinate
  // to showcase Leaflet MarkerCluster spiderfy for multi-flat residential garages!
  const INITIAL_SPOTS = [
    {
      id: 'spot-1',
      hostId: 'user-1',
      hostName: 'Tanvir Ahmed',
      hostPhone: '+880 1711-234567',
      title: 'Green Heritage Residence',
      area: 'Dhanmondi',
      fullAddress: 'House 24, Road 4, Dhanmondi, Dhaka',
      flatBay: 'Flat 4A • Bay A3',
      lat: 23.7461,
      lng: 90.3760,
      vehicleType: 'CAR',
      hourlyRate: 50,
      availableFrom: '08:00',
      availableUntil: '22:00',
      hasCctv: true,
      hasGuard: true,
      isCovered: true,
      verifiedHost: true,
      status: 'ACTIVE'
    },
    {
      id: 'spot-2',
      hostId: 'host-2',
      hostName: 'Mahmudul Hasan',
      hostPhone: '+880 1819-554433',
      title: 'Green Heritage Residence',
      area: 'Dhanmondi',
      fullAddress: 'House 24, Road 4, Dhanmondi, Dhaka',
      flatBay: 'Flat 3B • Bay B1',
      lat: 23.7461,
      lng: 90.3760,
      vehicleType: 'CAR',
      hourlyRate: 45,
      availableFrom: '09:00',
      availableUntil: '20:00',
      hasCctv: true,
      hasGuard: true,
      isCovered: true,
      verifiedHost: true,
      status: 'ACTIVE'
    },
    {
      id: 'spot-3',
      hostId: 'host-3',
      hostName: 'Farhana Rahman',
      hostPhone: '+880 1911-887766',
      title: 'Green Heritage Residence',
      area: 'Dhanmondi',
      fullAddress: 'House 24, Road 4, Dhanmondi, Dhaka',
      flatBay: 'Flat 6C • Bike Zone C2',
      lat: 23.7461,
      lng: 90.3760,
      vehicleType: 'BIKE',
      hourlyRate: 20,
      availableFrom: '07:00',
      availableUntil: '23:00',
      hasCctv: true,
      hasGuard: true,
      isCovered: true,
      verifiedHost: true,
      status: 'ACTIVE'
    },
    {
      id: 'spot-4',
      hostId: 'user-1',
      hostName: 'Tanvir Ahmed',
      hostPhone: '+880 1711-234567',
      title: 'Lakeview Tower Annex',
      area: 'Dhanmondi',
      fullAddress: 'House 12, Road 27 (Old), Dhanmondi, Dhaka',
      flatBay: 'Flat 5B • Covered Slot 02',
      lat: 23.7514,
      lng: 90.3752,
      vehicleType: 'CAR',
      hourlyRate: 60,
      availableFrom: '08:00',
      availableUntil: '22:00',
      hasCctv: true,
      hasGuard: true,
      isCovered: true,
      verifiedHost: true,
      status: 'ACTIVE'
    },
    {
      id: 'spot-5',
      hostId: 'host-4',
      hostName: 'Sabbir Hossain',
      hostPhone: '+880 1612-332211',
      title: 'Satmasjid Corner Villa',
      area: 'Dhanmondi',
      fullAddress: 'House 58, Road 9A, Dhanmondi, Dhaka',
      flatBay: 'Ground Floor • Bike Bay 05',
      lat: 23.7432,
      lng: 90.3718,
      vehicleType: 'BIKE',
      hourlyRate: 15,
      availableFrom: '08:00',
      availableUntil: '21:00',
      hasCctv: false,
      hasGuard: true,
      isCovered: true,
      verifiedHost: true,
      status: 'ACTIVE'
    },
    {
      id: 'spot-6',
      hostId: 'host-5',
      hostName: 'Kamrul Islam',
      hostPhone: '+880 1715-998877',
      title: 'Banani Heights Complex',
      area: 'Banani',
      fullAddress: 'House 42, Road 11, Block F, Banani, Dhaka',
      flatBay: 'Flat 7A • Basement Bay 07',
      lat: 23.7937,
      lng: 90.4066,
      vehicleType: 'CAR',
      hourlyRate: 70,
      availableFrom: '08:00',
      availableUntil: '23:00',
      hasCctv: true,
      hasGuard: true,
      isCovered: true,
      verifiedHost: true,
      status: 'ACTIVE'
    },
    {
      id: 'spot-7',
      hostId: 'host-6',
      hostName: 'Nadia Karim',
      hostPhone: '+880 1755-667788',
      title: 'Banani Heights Complex',
      area: 'Banani',
      fullAddress: 'House 42, Road 11, Block F, Banani, Dhaka',
      flatBay: 'Flat 2C • Bike Slot B4',
      lat: 23.7937,
      lng: 90.4066,
      vehicleType: 'BIKE',
      hourlyRate: 25,
      availableFrom: '08:00',
      availableUntil: '22:00',
      hasCctv: true,
      hasGuard: true,
      isCovered: true,
      verifiedHost: true,
      status: 'ACTIVE'
    },
    {
      id: 'spot-8',
      hostId: 'host-7',
      hostName: 'Ashraful Alam',
      hostPhone: '+880 1822-114455',
      title: 'Metro Gardenia Apt',
      area: 'Mirpur',
      fullAddress: 'Plot 18, Road 5, Block B, Mirpur 10, Dhaka',
      flatBay: 'Flat 3A • Garage Bay 03',
      lat: 23.8069,
      lng: 90.3687,
      vehicleType: 'CAR',
      hourlyRate: 40,
      availableFrom: '07:00',
      availableUntil: '22:00',
      hasCctv: true,
      hasGuard: true,
      isCovered: true,
      verifiedHost: true,
      status: 'ACTIVE'
    },
    {
      id: 'spot-9',
      hostId: 'host-8',
      hostName: 'Tariqul Hasan',
      hostPhone: '+880 1923-778899',
      title: 'Rupnagar Green Court',
      area: 'Mirpur',
      fullAddress: 'House 9, Road 12, Mirpur 2, Dhaka',
      flatBay: 'Ground • Bike Corner M2',
      lat: 23.8024,
      lng: 90.3592,
      vehicleType: 'BIKE',
      hourlyRate: 15,
      availableFrom: '08:00',
      availableUntil: '22:00',
      hasCctv: true,
      hasGuard: true,
      isCovered: false,
      verifiedHost: true,
      status: 'ACTIVE'
    },
    {
      id: 'spot-10',
      hostId: 'host-9',
      hostName: 'Shafiqul Bari',
      hostPhone: '+880 1718-445566',
      title: 'Sector 7 Courtyard',
      area: 'Uttara',
      fullAddress: 'House 31, Road 14, Sector 7, Uttara, Dhaka',
      flatBay: 'Flat 1B • Covered Bay U7',
      lat: 23.8732,
      lng: 90.3965,
      vehicleType: 'CAR',
      hourlyRate: 45,
      availableFrom: '08:00',
      availableUntil: '22:00',
      hasCctv: true,
      hasGuard: true,
      isCovered: true,
      verifiedHost: true,
      status: 'ACTIVE'
    },
    {
      id: 'spot-11',
      hostId: 'host-10',
      hostName: 'Rezaul Karim',
      hostPhone: '+880 1712-901234',
      title: 'Dilkusha Residency',
      area: 'Motijheel',
      fullAddress: 'Building 15, Dilkusha C/A, Motijheel, Dhaka',
      flatBay: 'Basement Level 1 • Slot D4',
      lat: 23.7295,
      lng: 90.4188,
      vehicleType: 'CAR',
      hourlyRate: 75,
      availableFrom: '08:30',
      availableUntil: '19:30',
      hasCctv: true,
      hasGuard: true,
      isCovered: true,
      verifiedHost: true,
      status: 'ACTIVE'
    },
    {
      id: 'spot-12',
      hostId: 'host-11',
      hostName: 'Mizanur Rahman',
      hostPhone: '+880 1677-345678',
      title: 'Shapla Court Annex',
      area: 'Motijheel',
      fullAddress: 'Plot 8, Toyenbee Circular Rd, Motijheel, Dhaka',
      flatBay: 'Gate Side • Bike Slot S1',
      lat: 23.7336,
      lng: 90.4162,
      vehicleType: 'BIKE',
      hourlyRate: 25,
      availableFrom: '08:00',
      availableUntil: '20:00',
      hasCctv: true,
      hasGuard: true,
      isCovered: true,
      verifiedHost: true,
      status: 'ACTIVE'
    }
  ];

  const today = getTodayIsoDate();

  const INITIAL_BOOKINGS = [
    {
      id: 'NP-2026-1041',
      spotId: 'spot-1',
      hostId: 'user-1',
      driverId: 'driver-99',
      driverName: 'Mehedi Hasan',
      vehiclePlate: 'DHAKA METRO-GA 33-9012',
      date: today,
      durationMode: 'Hourly',
      startTime: '11:00',
      endTime: '13:00',
      totalAmount: 100,
      status: 'CONFIRMED',
      paymentMethod: 'Paid via bKash',
      createdAt: `${today} 09:15`
    },
    {
      id: 'NP-2026-1038',
      spotId: 'spot-4',
      hostId: 'user-1',
      driverId: 'driver-88',
      driverName: 'Sadia Afrin',
      vehiclePlate: 'DHAKA METRO-KHA 15-4421',
      date: today,
      durationMode: 'Hourly',
      startTime: '09:00',
      endTime: '12:00',
      totalAmount: 180,
      status: 'CONFIRMED',
      paymentMethod: 'Paid via Nagad',
      createdAt: `${today} 08:30`
    },
    {
      id: 'NP-2026-1045',
      spotId: 'spot-6',
      hostId: 'host-5',
      driverId: 'user-1',
      driverName: 'Tanvir Ahmed',
      vehiclePlate: 'DHAKA METRO-GA 12-3456',
      date: today,
      durationMode: 'Hourly',
      startTime: '15:00',
      endTime: '18:00',
      totalAmount: 210,
      status: 'CONFIRMED',
      paymentMethod: 'Paid via bKash',
      createdAt: `${today} 10:05`
    }
  ];

  const INITIAL_KYC_REQUESTS = [
    {
      id: 'KYC-2026-01',
      userId: 'applicant-1',
      applicantName: 'Rafiqul Islam',
      phone: '+880 1714-662211',
      buildingAddress: 'House 19, Road 27, Dhanmondi (Flat 6B)',
      nidNumber: '1988269123456',
      status: 'PENDING',
      submittedAt: 'Today, 10:20 AM',
      adminRemarks: '',
      docs: {
        nidUrl: createSampleNidSvg('Rafiqul Islam', '1988269123456'),
        taxSlipUrl: createSampleTaxSlipSvg('House 19, Rd 27, Dhanmondi (Flat 6B)', 'Rafiqul Islam'),
        garagePhotoUrl: createSampleGaragePhotoSvg('BAY 6B')
      }
    },
    {
      id: 'KYC-2026-02',
      userId: 'applicant-2',
      applicantName: 'Nusrat Jahan',
      phone: '+880 1817-990022',
      buildingAddress: 'House 7, Road 7, Block H, Banani (Flat 2A)',
      nidNumber: '1993269876543',
      status: 'PENDING',
      submittedAt: 'Today, 11:45 AM',
      adminRemarks: '',
      docs: {
        nidUrl: createSampleNidSvg('Nusrat Jahan', '1993269876543'),
        taxSlipUrl: createSampleTaxSlipSvg('House 7, Rd 7, Banani (Flat 2A)', 'Nusrat Jahan'),
        garagePhotoUrl: createSampleGaragePhotoSvg('SLOT 2A')
      }
    },
    {
      id: 'KYC-2026-00',
      userId: 'user-1',
      applicantName: 'Tanvir Ahmed',
      phone: '+880 1711-234567',
      buildingAddress: 'House 24, Road 4, Dhanmondi (Flat 4A)',
      nidNumber: '1995269445566',
      status: 'APPROVED',
      submittedAt: 'Yesterday, 4:10 PM',
      adminRemarks: 'NID, Holding Tax receipt, and Bay A3 pillar photo verified.',
      docs: {
        nidUrl: createSampleNidSvg('Tanvir Ahmed', '1995269445566'),
        taxSlipUrl: createSampleTaxSlipSvg('House 24, Rd 4, Dhanmondi (Flat 4A)', 'Tanvir Ahmed'),
        garagePhotoUrl: createSampleGaragePhotoSvg('BAY A3')
      }
    }
  ];

  window.NirapodData = {
    AREA_COORDS,
    INITIAL_ACCOUNTS,
    DEFAULT_USER,
    INITIAL_SPOTS,
    INITIAL_BOOKINGS,
    INITIAL_KYC_REQUESTS,
    getTodayIsoDate,
    createSampleNidSvg,
    createSampleTaxSlipSvg,
    createSampleGaragePhotoSvg
  };
})();
