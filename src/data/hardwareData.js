/**
 * Preserved hardware specifications database for the 7 core components.
 * Parameterized by centralized store state for reactive live readings.
 */

export const HARDWARE_COMPONENTS = {
  esp32: {
    id: 'esp32',
    title: 'ESP-WROOM-32 Microcontroller',
    subtitle: 'Central Security Controller & Logic Core',
    tag: 'MCU CONTROLLER',
    specs: {
      Architecture: 'Dual-Core 32-bit Xtensa LX6 @ 240 MHz',
      'Operating Voltage': '3.3V DC (Internal LDO via 5V Vin pin)',
      'Door Input Pin': 'GPIO 4 (Internal Pull-Up)',
      'Alarm Output Pin': 'GPIO 18 (Digital Output to Siren)',
      'Network Connectivity': '2.4 GHz Wi-Fi (802.11 b/g/n)',
      'Flash Memory': '4MB SPI Flash'
    },
    responsibilities: [
      'Applies the automatic 11:00 PM closing security rule in software.',
      'Continuously polls binary digital input from magnetic door sensor (GPIO 4).',
      'Drives the local 5V piezo siren on after-hours unauthorized entry (GPIO 18).',
      'Formats and dispatches push notification packets via local Wi-Fi network.'
    ],
    getLiveStatus(state) {
      if (!state.devices.esp32Online) {
        return {
          Mode: 'OFFLINE (SIMULATED DISCONNECT)',
          'GPIO 4 (Door In)': 'NO SIGNAL',
          'GPIO 18 (Buzzer Out)': 'FLOAT / INACTIVE',
          'Power Rail': '0.00V (Disconnected)',
          'CPU Heartbeat': 'TIMEOUT'
        };
      }
      const isAlarm = state.alarmStatus === 'ACTIVE';
      const isArmed = state.securityMode === 'AFTER_HOURS';
      return {
        Mode: isAlarm ? 'CRITICAL ALARM PROCESSING' : isArmed ? 'ARMED (AFTER-HOURS)' : 'NORMAL MONITORING',
        'GPIO 4 (Door In)': state.doorStatus === 'OPEN' ? 'LOGIC HIGH (3.3V - Circuit Broken)' : 'LOGIC LOW (0V - Circuit Closed)',
        'GPIO 18 (Buzzer Out)': isAlarm ? 'LOGIC HIGH (3.3V - Buzzer Sounding)' : 'LOGIC LOW (0V - Standby)',
        'Power Rail': '5.04V DC Vin / 3.30V Core',
        'CPU Heartbeat': 'Healthy (Active 1000ms loop)'
      };
    }
  },
  door: {
    id: 'door',
    title: 'Magnetic Reed Contact Sensor',
    subtitle: 'Perimeter Intrusion Detection Sensor',
    tag: 'DIGITAL INPUT SENSOR',
    specs: {
      'Sensor Type': 'Surface-Mounted Magnetic Reed Switch',
      'Circuit Loop': 'Normally Closed (NC) Loop',
      Interfacing: 'Direct connection to ESP32 GPIO 4',
      'Sensitivity Gap': '15mm - 20mm magnetic break distance',
      'Alarm Priority': 'PRIMARY ALARM TRIGGER (Armed at/after 11 PM)',
      'Wiring Terminals': 'VCC (5V), SIGNAL (GPIO 4), GND'
    },
    responsibilities: [
      'Monitors physical open/close state of the retail shop front entrance.',
      'Maintains closed electrical continuity when door magnet is aligned.',
      'Opens electrical contact immediately when door is pushed open.',
      'Triggers security alert ONLY when security mode is AFTER-HOURS.'
    ],
    getLiveStatus(state) {
      const isDoorOpen = state.doorStatus === 'OPEN';
      const isArmed = state.securityMode === 'AFTER_HOURS';
      return {
        'Physical State': isDoorOpen ? 'OPEN (Magnet Separated)' : 'CLOSED (Magnet Aligned)',
        'Circuit Continuity': isDoorOpen ? 'BROKEN (Open Circuit)' : 'CONTINUOUS (Closed Loop)',
        'Arming Schedule': isArmed ? 'ARMED (Past 11:00 PM Closing)' : 'DISARMED (Normal Business Hours)',
        'Signal Output Line': isDoorOpen ? '3.3V (Trigger Level)' : '0.0V (Normal Level)',
        'Last Event': state.lastDoorEvent || 'None recorded'
      };
    }
  },
  buzzer: {
    id: 'buzzer',
    title: 'Piezoelectric Siren / Buzzer',
    subtitle: 'Local Audible Deterrent Module',
    tag: 'AUDIBLE ALARM OUTPUT',
    specs: {
      'Module Type': 'Active 5V Piezoelectric Siren',
      'Sound Pressure': '95 dB @ 10 cm continuous resonant tone',
      'Control Interface': 'NPN Transistor Switch driven by GPIO 18',
      'Operating Voltage': '5.0V DC Rail',
      'Wiring Leads': '+ Lead (GPIO 18), - Lead (Common GND)',
      'Trigger Condition': 'Protected door opening after 11:00 PM'
    },
    responsibilities: [
      'Provides instantaneous high-decibel audible alarm on premises.',
      'Operates under strict software logic from the ESP32 controller.',
      'Remains silent during daytime normal door operations.',
      'Latches active during after-hours breach until operator reset.'
    ],
    getLiveStatus(state) {
      const isAlarm = state.alarmStatus === 'ACTIVE';
      return {
        'Siren Audio State': isAlarm ? 'ACTIVE (SOUNDING 95 dB)' : 'STANDBY (SILENT)',
        'Control Line (GPIO 18)': isAlarm ? 'LOGIC HIGH (3.3V Active Drive)' : 'LOGIC LOW (0V)',
        'Current Draw': isAlarm ? '45 mA (Active Siren)' : '0 mA (Idle Standby)',
        'Physical Alert': isAlarm ? 'Vibrating Alert Active' : 'Normal'
      };
    }
  },
  wifi: {
    id: 'wifi',
    title: 'Wi-Fi 802.11 b/g/n Network Module',
    subtitle: 'Wireless Data & Notification Gateway',
    tag: 'NETWORK INTERFACE',
    specs: {
      Frequency: '2.4 GHz ISM Band (Channels 1-13)',
      'Tx Power': '+19.5 dBm at antenna port',
      'Network Protocol': 'TCP/IP with Secure Push Dispatch',
      'Transmission Latency': '< 20ms to push notification broker',
      'Interface Type': 'Built-in ESP32 PCB Radio Antenna'
    },
    responsibilities: [
      'Maintains persistent wireless link with local access point.',
      'Transmits real-time security alert packets when alarm is triggered.',
      'Provides connectivity for remote dashboard state updates.'
    ],
    getLiveStatus(state) {
      if (!state.devices.esp32Online) {
        return {
          'Wireless Link': 'DISCONNECTED',
          'Signal Strength': 'N/A',
          'Packet Dispatch Mode': 'OFFLINE',
          'Gateway Latency': '--'
        };
      }
      const isAlarm = state.alarmStatus === 'ACTIVE';
      return {
        'Wireless Link': 'CONNECTED (SSID: Shop_Secure_Net)',
        'Signal Strength': '-58 dBm (Strong)',
        'Packet Dispatch Mode': isAlarm ? 'DISPATCHING ALERT PACKET' : 'IDLE HEARTBEAT',
        'Gateway Latency': '12ms'
      };
    }
  },
  phone: {
    id: 'phone',
    title: 'Shop Owner Mobile Push Receiver',
    subtitle: 'Remote Security Alert Endpoint',
    tag: 'ALERT RECEIVER',
    specs: {
      'Endpoint Type': 'Smartphone Push Notification Client',
      'Notification Priority': 'CRITICAL / URGENT (High-priority alert)',
      'Payload Contents': 'Timestamp, Zone 1 Door, Severity Level',
      'Sound Channel': 'Loud Siren Chime',
      'Notification Status': 'STANDBY / READY (Simulated)'
    },
    responsibilities: [
      'Receives instant push notifications if after-hours intrusion occurs.',
      "Displays timestamp and alert banner on the owner's lock screen.",
      'Stores notification record for verification and police reporting.'
    ],
    getLiveStatus(state) {
      const notif = state.activeNotification;
      return {
        'Client State': notif ? 'ALERT RECEIVED & DISPLAYED' : 'CONNECTED & LISTENING',
        'Last Dispatch Time': notif ? notif.time : 'None',
        'Alert Level': notif ? 'CRITICAL INTRUSION DETECTED' : 'NORMAL',
        'Push Confirmation': notif ? 'ACKNOWLEDGED (SIMULATED)' : 'READY'
      };
    }
  },
  cctv: {
    id: 'cctv',
    title: '1080p HD CCTV Surveillance Camera',
    subtitle: 'Visual Surveillance & Recording System',
    tag: 'VIDEO SURVEILLANCE',
    specs: {
      'Video Resolution': '1920 x 1080 (1080p) @ 30 FPS',
      'Field of View': '110° Wide-Angle Lens overlooking entrance',
      'Stream Protocol': 'RTSP / ONVIF IP Stream to Local NVR (Simulated)',
      'Alarm Linkage': 'DISCONNECTED (Surveillance & evidence only)',
      'Transmission Line': 'Direct Coaxial/IP Cable to Storage Hub'
    },
    responsibilities: [
      'Provides continuous 24/7 video recording of the retail shop.',
      'Supplies visual evidence for post-event verification.',
      'Motion detection is monitored visually, NEVER triggers alarm.'
    ],
    getLiveStatus(state) {
      const cam01 = state.cameras.find((c) => c.id === 'CAM-01');
      const onlineCount = state.cameras.filter((c) => c.status === 'ONLINE').length;
      const anyMotion = state.cameras.some((c) => c.motionActive);
      return {
        'Video Feed': `${cam01?.status || 'ONLINE'} (${onlineCount}/${state.cameras.length} Cams Active)`,
        'Motion State': anyMotion ? 'MOTION DETECTED (ISOLATED)' : 'CLEAR',
        'Alarm Circuit Link': 'ISOLATED BY DESIGN (No alarm output)',
        'Storage Hub Link': 'SIMULATED LOCAL NVR (1080p)'
      };
    }
  },
  power: {
    id: 'power',
    title: '5V DC Regulated Power Supply',
    subtitle: 'Main System Power Bus',
    tag: 'POWER SUPPLY',
    specs: {
      'AC Input': '100 - 240V AC, 50/60 Hz',
      'DC Output': '5.0V DC Regulated @ 2.0A Maximum',
      Protection: 'Over-Voltage, Over-Current & Short-Circuit',
      'Power Rails': '5V Main Rail (Orange Wire) + Ground Bus (Black Wire)',
      Terminals: '+5V VCC, GND (0V)'
    },
    responsibilities: [
      'Supplies stable 5V DC power to the ESP32 microcontroller.',
      'Powers the magnetic reed sensor circuit and local buzzer.',
      'Ensures continuous operation without power fluctuations.'
    ],
    getLiveStatus(state) {
      return {
        'Main Rail Voltage': '5.04V DC (Regulated & Stable)',
        'Current Consumption': state.alarmStatus === 'ACTIVE' ? '185 mA (Alarm Active)' : '92 mA (Normal)',
        'Ground Potential': '0.00V (Common Ground Ref)',
        'Supply Health': 'NORMAL / CONTINUOUS'
      };
    }
  }
};
