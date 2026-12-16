/**
 * Six simulated CCTV camera definitions.
 * All camera feeds are static local WebP demonstration stills, never live RTSP streams.
 */

export const INITIAL_CAMERAS = [
  {
    id: 'CAM-01',
    name: 'Main Entrance',
    zone: 'Front Perimeter',
    image: './assets/cameras/cam-01.webp',
    status: 'ONLINE',
    resolution: '1920x1080',
    fps: 30,
    bitrate: '4.2 Mbps',
    codec: 'H.264',
    alarmLinkage: 'DISCONNECTED (BY DESIGN)',
    motionActive: false,
    motionCount: 3,
    lastMotionAt: null
  },
  {
    id: 'CAM-02',
    name: 'Cash Counter',
    zone: 'POS & Register',
    image: './assets/cameras/cam-02.webp',
    status: 'ONLINE',
    resolution: '1920x1080',
    fps: 30,
    bitrate: '3.8 Mbps',
    codec: 'H.264',
    alarmLinkage: 'DISCONNECTED (BY DESIGN)',
    motionActive: false,
    motionCount: 2,
    lastMotionAt: null
  },
  {
    id: 'CAM-03',
    name: 'Retail Floor',
    zone: 'Central Aisles',
    image: './assets/cameras/cam-03.webp',
    status: 'ONLINE',
    resolution: '1920x1080',
    fps: 25,
    bitrate: '3.5 Mbps',
    codec: 'H.264',
    alarmLinkage: 'DISCONNECTED (BY DESIGN)',
    motionActive: false,
    motionCount: 5,
    lastMotionAt: null
  },
  {
    id: 'CAM-04',
    name: 'Storage Room',
    zone: 'Back Inventory',
    image: './assets/cameras/cam-04.webp',
    status: 'ONLINE',
    resolution: '1280x720',
    fps: 20,
    bitrate: '2.1 Mbps',
    codec: 'H.265',
    alarmLinkage: 'DISCONNECTED (BY DESIGN)',
    motionActive: false,
    motionCount: 1,
    lastMotionAt: null
  },
  {
    id: 'CAM-05',
    name: 'Rear Entrance',
    zone: 'Service Corridor',
    image: './assets/cameras/cam-05.webp',
    status: 'ONLINE',
    resolution: '1920x1080',
    fps: 30,
    bitrate: '3.9 Mbps',
    codec: 'H.264',
    alarmLinkage: 'DISCONNECTED (BY DESIGN)',
    motionActive: false,
    motionCount: 0,
    lastMotionAt: null
  },
  {
    id: 'CAM-06',
    name: 'Exterior / Parking',
    zone: 'Storefront Lot',
    image: './assets/cameras/cam-06.webp',
    status: 'ONLINE',
    resolution: '1920x1080',
    fps: 25,
    bitrate: '4.0 Mbps',
    codec: 'H.265',
    alarmLinkage: 'DISCONNECTED (BY DESIGN)',
    motionActive: false,
    motionCount: 4,
    lastMotionAt: null
  }
];
