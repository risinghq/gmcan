import type { ApplicantProfile } from "@gmcan/contracts/public";

interface ProfileText {
  title: string;
  description: string;
  affiliation: string;
  help: string;
}

export const PROFILE_TEXT: Record<ApplicantProfile, ProfileText> = {
  student: {
    title: $localize`Estudiante o tesista`,
    description: $localize`Pregrado, maestría o doctorado. Revisa antes los temas de tesis abiertos.`,
    affiliation: $localize`Universidad y carrera`,
    help: $localize`Indica tu nivel de estudios y, si lo tienes, el tema de tesis que te interesa.`,
  },
  researcher: {
    title: $localize`Investigador`,
    description: $localize`Propuestas de colaboración, estancias o proyectos conjuntos.`,
    affiliation: $localize`Institución`,
    help: $localize`Describe brevemente la colaboración que propones.`,
  },
  organization: {
    title: $localize`Empresa o institución`,
    description: $localize`Servicios de simulación, asesoría, programas a medida o capacitación.`,
    affiliation: $localize`:organization field label:Empresa o institución`,
    help: $localize`Describe el servicio que necesitas y los plazos.`,
  },
};
