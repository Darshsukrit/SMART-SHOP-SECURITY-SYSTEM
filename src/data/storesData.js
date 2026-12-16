/**
 * Simulated retail store profiles and operator identity.
 */

export const STORES = [
  {
    id: 'STORE-01',
    name: 'Main Street Retail',
    code: 'STR-01',
    address: '412 Main St, Downtown',
    hours: '06:00 - 23:00',
    primaryDoor: 'Front Main Entrance (Zone 1)'
  },
  {
    id: 'STORE-02',
    name: 'Westside Express Mart',
    code: 'STR-02',
    address: '89 West Ave, Suite B',
    hours: '06:00 - 23:00',
    primaryDoor: 'Front Glass Entrance (Zone 1)'
  }
];

export const DEFAULT_OPERATOR = {
  id: 'OP-01',
  name: 'Duty Operator',
  role: 'Shift Supervisor'
};
