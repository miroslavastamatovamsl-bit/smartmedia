export interface VehicleServiceEntry {
  id: string;
  date: string;
  mileageKm: number;
  type: 'oil' | 'repair' | 'tires' | 'inspection' | 'other';
  description: string;
  costBgn: number;
  nextServiceMileageKm?: number;
  performer?: string;
}

export interface VehicleDocuments {
  insuranceExpiry?: string; // Гражданска отговорност YYYY-MM-DD
  motExpiry?: string;       // ГТП YYYY-MM-DD
  vignetteExpiry?: string;  // Винетка YYYY-MM-DD
  cascoExpiry?: string;     // Автокаско YYYY-MM-DD
  currentMileageKm?: number;
}
