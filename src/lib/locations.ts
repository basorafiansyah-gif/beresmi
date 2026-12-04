export type CityName = "Makassar" | "Maros" | "Gowa";

export interface DistrictOption {
  name: string;
  latitude: number;
  longitude: number;
}

export interface CityConfig {
  name: CityName;
  center: {
    latitude: number;
    longitude: number;
  };
  districts: DistrictOption[];
}

export const CITIES: CityName[] = ["Makassar", "Maros", "Gowa"];

export const CITY_LOCATIONS: Record<CityName, CityConfig> = {
  Makassar: {
    name: "Makassar",
    center: { latitude: -5.1477, longitude: 119.4327 },
    districts: [
      { name: "Panakkukang", latitude: -5.1536, longitude: 119.4494 },
      { name: "Rappocini", latitude: -5.1684, longitude: 119.4357 },
      { name: "Tamalanrea", latitude: -5.1342, longitude: 119.4956 },
      { name: "Biringkanaya", latitude: -5.1072, longitude: 119.5173 },
      { name: "Manggala", latitude: -5.1665, longitude: 119.4864 },
      { name: "Tamalate", latitude: -5.1843, longitude: 119.4137 },
      { name: "Makassar", latitude: -5.1387, longitude: 119.4241 },
      { name: "Ujung Pandang", latitude: -5.1404, longitude: 119.4099 },
      { name: "Mariso", latitude: -5.1583, longitude: 119.4084 },
      { name: "Mamajang", latitude: -5.1558, longitude: 119.4158 },
      { name: "Wajo", latitude: -5.1257, longitude: 119.4119 },
      { name: "Bontoala", latitude: -5.1306, longitude: 119.4239 },
      { name: "Tallo", latitude: -5.1186, longitude: 119.4355 },
      { name: "Ujung Tanah", latitude: -5.1118, longitude: 119.4143 },
    ],
  },
  Maros: {
    name: "Maros",
    center: { latitude: -5.0029, longitude: 119.5724 },
    districts: [
      { name: "Turikale", latitude: -5.0044, longitude: 119.5742 },
      { name: "Mandai", latitude: -5.0695, longitude: 119.5467 },
      { name: "Marusu", latitude: -5.0352, longitude: 119.5128 },
      { name: "Moncongloe", latitude: -5.1256, longitude: 119.5554 },
      { name: "Tanralili", latitude: -5.0725, longitude: 119.6213 },
      { name: "Lau", latitude: -4.9682, longitude: 119.5724 },
      { name: "Bontoa", latitude: -4.9255, longitude: 119.5482 },
      { name: "Bantimurung", latitude: -5.0169, longitude: 119.6695 },
      { name: "Simbang", latitude: -5.0512, longitude: 119.6542 },
      { name: "Maros Baru", latitude: -5.0021, longitude: 119.5382 },
    ],
  },
  Gowa: {
    name: "Gowa",
    center: { latitude: -5.2063, longitude: 119.4557 },
    districts: [
      { name: "Somba Opu", latitude: -5.2072, longitude: 119.4555 },
      { name: "Pallangga", latitude: -5.2244, longitude: 119.4426 },
      { name: "Bontomarannu", latitude: -5.2179, longitude: 119.5322 },
      { name: "Pattallassang", latitude: -5.2036, longitude: 119.5594 },
      { name: "Barombong", latitude: -5.2351, longitude: 119.4038 },
      { name: "Bajeng", latitude: -5.2869, longitude: 119.4163 },
      { name: "Bajeng Barat", latitude: -5.2812, longitude: 119.3761 },
      { name: "Parangloe", latitude: -5.2442, longitude: 119.6153 },
      { name: "Bontonompo", latitude: -5.3514, longitude: 119.3831 },
      { name: "Tinggimoncong", latitude: -5.2528, longitude: 119.8634 },
    ],
  },
};

export const DEFAULT_CITY: CityName = "Makassar";
export const DEFAULT_DISTRICT = "Panakkukang";

export function isCityName(value: string): value is CityName {
  return value === "Makassar" || value === "Maros" || value === "Gowa";
}

export function getDistrictsForCity(city: CityName): DistrictOption[] {
  return CITY_LOCATIONS[city].districts;
}

export function getDistrictCoords(
  city: CityName,
  districtName: string
): { latitude: number; longitude: number } {
  const districts = CITY_LOCATIONS[city].districts;
  const found = districts.find(
    (d) => d.name.toLowerCase() === districtName.toLowerCase()
  );
  if (found) {
    return { latitude: found.latitude, longitude: found.longitude };
  }
  return CITY_LOCATIONS[city].center;
}
