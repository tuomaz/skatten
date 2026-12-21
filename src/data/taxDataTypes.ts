export interface Parish {
  id: string;
  name: string;
  municipalRate: number;
  regionalRate: number;
  funeralRate: number;
  churchRate: number;
}

export interface MunicipalityData {
  name: string;
  parishes: Parish[];
}
