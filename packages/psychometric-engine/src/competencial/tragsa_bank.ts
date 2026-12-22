import type { CompetencyId, CompetencyTriad } from '../types';

/**
 * Banco calibrado de 60 tríadas competenciales (180 afirmaciones) para la Prueba Competencial de Tragsa.
 * Formato real de elección forzosa: de cada bloque de 3 afirmaciones el candidato señala
 * la que MEJOR (M) y la que PEOR (P) describe su forma habitual de actuar en el trabajo.
 *
 * Incluye 12 grupos de consistencia interna (consistencyGroup) para detectar contradicciones
 * entre bloques equivalentes — factor crítico en pruebas ipsativas eliminatorias.
 */
type RawStmt = [string, CompetencyId, 1 | -1];
type RawTriad = {
  contextTag: string;
  consistencyGroup?: string;
  stmts: [RawStmt, RawStmt, RawStmt];
};

const RAW_TRIADS: readonly RawTriad[] = [
  {
    contextTag: 'Planificación y plazos',
    consistencyGroup: 'cg_plazos',
    stmts: [
      ['Planifico mis tareas por adelantado para entregar los trabajos antes de la fecha límite.', 'orientacion_resultados', 1],
      ['Prefiero consultar al equipo antes de cerrar una decisión que afecta a varias áreas.', 'trabajo_equipo', 1],
      ['Cuando un procedimiento se vuelve monótono, suelo posponerlo hasta que urge.', 'autonomia_responsabilidad', -1],
    ],
  },
  {
    contextTag: 'Incidencias en campo',
    consistencyGroup: 'cg_incidencias',
    stmts: [
      ['Ante una avería o incidencia imprevista, analizo primero los datos objetivos antes de actuar.', 'resolucion_problemas', 1],
      ['Me adapto con rapidez cuando cambian las prioridades de una jornada por una urgencia.', 'adaptabilidad_servicio', 1],
      ['Si un problema no corresponde exactamente a mi puesto, prefiero no implicarme.', 'iniciativa_proactividad', -1],
    ],
  },
  {
    contextTag: 'Colaboración diaria',
    consistencyGroup: 'cg_equipo',
    stmts: [
      ['Comparto abiertamente la información técnica para que cualquier compañero pueda avanzar.', 'trabajo_equipo', 1],
      ['Propongo mejoras prácticas cuando detecto pasos redundantes en la forma de trabajar.', 'iniciativa_proactividad', 1],
      ['Me cuesta aceptar sugerencias de otros cuando estoy convencido de mi propio método.', 'adaptabilidad_servicio', -1],
    ],
  },
  {
    contextTag: 'Responsabilidad y errores',
    consistencyGroup: 'cg_errores',
    stmts: [
      ['Si cometo un error en un informe o medición, lo comunico enseguida y propongo cómo corregirlo.', 'autonomia_responsabilidad', 1],
      ['Reviso cuidadosamente cada cifra y requisito antes de dar una tarea por terminada.', 'orientacion_resultados', 1],
      ['Cuando hay mucha presión de tiempo, suelo saltarme comprobaciones secundarias.', 'resolucion_problemas', -1],
    ],
  },
  {
    contextTag: 'Servicio público y trato',
    consistencyGroup: 'cg_servicio',
    stmts: [
      ['Mantengo un trato respetuoso y constructivo incluso con interlocutores difíciles.', 'adaptabilidad_servicio', 1],
      ['Asumo la responsabilidad de organizar mi agenda sin necesidad de supervisión continua.', 'autonomia_responsabilidad', 1],
      ['Evito ofrecerme voluntario para tareas nuevas si nadie me lo pide expresamente.', 'iniciativa_proactividad', -1],
    ],
  },
  {
    contextTag: 'Análisis técnico',
    consistencyGroup: 'cg_analisis',
    stmts: [
      ['Descompongo los problemas complejos en partes manejables para encontrar la causa raíz.', 'resolucion_problemas', 1],
      ['Me motiva superar los estándares de calidad fijados en los pliegos del proyecto.', 'orientacion_resultados', 1],
      ['Prefiero trabajar completamente aislado sin coordinarme con otros departamentos.', 'trabajo_equipo', -1],
    ],
  },
  {
    contextTag: 'Cambios de normativa',
    consistencyGroup: 'cg_cambios',
    stmts: [
      ['Aprendo con interés nuevas herramientas digitales o normativas cuando se implantan.', 'adaptabilidad_servicio', 1],
      ['Me anticipo a posibles cuellos de botella avisando con margen al responsable.', 'iniciativa_proactividad', 1],
      ['Cuando cambian las instrucciones sobre la marcha, me bloqueo y bajo mi rendimiento.', 'orientacion_resultados', -1],
    ],
  },
  {
    contextTag: 'Apoyo a compañeros',
    consistencyGroup: 'cg_apoyo',
    stmts: [
      ['Ayudo a los compañeros nuevos a integrarse y comprender los procedimientos de trabajo.', 'trabajo_equipo', 1],
      ['Cumplo mis compromisos aunque surjan dificultades inesperadas durante la semana.', 'autonomia_responsabilidad', 1],
      ['Ante una duda técnica compleja, improviso una salida rápida en vez de contrastarla.', 'resolucion_problemas', -1],
    ],
  },
  {
    contextTag: 'Iniciativa y mejora',
    consistencyGroup: 'cg_iniciativa',
    stmts: [
      ['Busco soluciones alternativas cuando los recursos disponibles son limitados.', 'iniciativa_proactividad', 1],
      ['Contrasto distintas opciones valorando riesgos, plazos y costes antes de elegir.', 'resolucion_problemas', 1],
      ['Solo me esfuerzo por cumplir lo estrictamente mínimo exigido para pasar el día.', 'orientacion_resultados', -1],
    ],
  },
  {
    contextTag: 'Gestión de prioridades',
    consistencyGroup: 'cg_prioridades',
    stmts: [
      ['Distingo con claridad lo urgente de lo importante cuando se acumulan varios encargos.', 'autonomia_responsabilidad', 1],
      ['Escucho con atención los puntos de vista de todos antes de mediar en un desacuerdo.', 'trabajo_equipo', 1],
      ['Tiendo a justificar los retrasos culpando a factores externos o a otros equipos.', 'adaptabilidad_servicio', -1],
    ],
  },
  {
    contextTag: 'Calidad y seguridad',
    consistencyGroup: 'cg_calidad',
    stmts: [
      ['Respeto rigurosamente los protocolos de seguridad y calidad aunque supongan más esfuerzo.', 'orientacion_resultados', 1],
      ['Valoro positivamente el feedback constructivo para mejorar mi desempeño profesional.', 'adaptabilidad_servicio', 1],
      ['Suelo dejar los detalles de documentación para el último momento.', 'autonomia_responsabilidad', -1],
    ],
  },
  {
    contextTag: 'Resolución bajo presión',
    consistencyGroup: 'cg_presion',
    stmts: [
      ['Mantengo la calma y el criterio ordenado cuando surge una emergencia operativa.', 'resolucion_problemas', 1],
      ['Tomo la iniciativa para coordinar tareas cuando nadie asume el liderazgo en un imprevisto.', 'iniciativa_proactividad', 1],
      ['Si un compañero va atrasado, considero que es exclusivamente su problema.', 'trabajo_equipo', -1],
    ],
  },

  // --- Bloques 13..24: Pares de consistencia (mismo constructo con redacción distinta) ---
  {
    contextTag: 'Cumplimiento de hitos',
    consistencyGroup: 'cg_plazos',
    stmts: [
      ['Organizo mis entregas con margen suficiente para evitar apuros de última hora.', 'orientacion_resultados', 1],
      ['Cuento con la opinión de mi equipo cuando una tarea repercute en el trabajo común.', 'trabajo_equipo', 1],
      ['Retraso las gestiones rutinarias que me resultan poco atractivas.', 'autonomia_responsabilidad', -1],
    ],
  },
  {
    contextTag: 'Respuesta ante imprevistos',
    consistencyGroup: 'cg_incidencias',
    stmts: [
      ['Recopilo los hechos relevantes antes de decidir la solución a un fallo técnico.', 'resolucion_problemas', 1],
      ['Reorganizo mis tareas sin perder eficacia si entra una actuación prioritaria.', 'adaptabilidad_servicio', 1],
      ['Prefiero no intervenir en problemas que quedan ligeramente fuera de mi cometido.', 'iniciativa_proactividad', -1],
    ],
  },
  {
    contextTag: 'Sinergia de grupo',
    consistencyGroup: 'cg_equipo',
    stmts: [
      ['Facilito documentación y conocimientos útiles a mis compañeros sin reservas.', 'trabajo_equipo', 1],
      ['Planteo ideas constructivas para simplificar procesos ineficientes.', 'iniciativa_proactividad', 1],
      ['Rechazo fácilmente otros enfoques cuando creo tener la razón.', 'adaptabilidad_servicio', -1],
    ],
  },
  {
    contextTag: 'Transparencia y rigor',
    consistencyGroup: 'cg_errores',
    stmts: [
      ['Reconozco abiertamente mis equivocaciones y me ocupo enseguida de subsanarlas.', 'autonomia_responsabilidad', 1],
      ['Verifico los datos clave de mi trabajo antes de entregarlo al responsable.', 'orientacion_resultados', 1],
      ['Bajo presión omito verificaciones técnicas para terminar cuanto antes.', 'resolucion_problemas', -1],
    ],
  },
  {
    contextTag: 'Vocación de servicio',
    consistencyGroup: 'cg_servicio',
    stmts: [
      ['Trato con cortesía y profesionalidad a ciudadanos y administraciones en cualquier situación.', 'adaptabilidad_servicio', 1],
      ['Gestiono mi carga laboral de forma autónoma cumpliendo los acuerdos adquiridos.', 'autonomia_responsabilidad', 1],
      ['Espero siempre instrucciones detalladas antes de dar un paso adicional.', 'iniciativa_proactividad', -1],
    ],
  },
  {
    contextTag: 'Rigor metodológico',
    consistencyGroup: 'cg_analisis',
    stmts: [
      ['Analizo las causas profundas de un fallo para evitar que vuelva a repetirse.', 'resolucion_problemas', 1],
      ['Persigo alcanzar resultados de alta calidad acordes con el interés público.', 'orientacion_resultados', 1],
      ['Evito participar en dinámicas de coordinación grupal siempre que puedo.', 'trabajo_equipo', -1],
    ],
  },
  {
    contextTag: 'Adaptación tecnológica',
    consistencyGroup: 'cg_cambios',
    stmts: [
      ['Me actualizo con rapidez cuando se incorporan nuevos sistemas o protocolos.', 'adaptabilidad_servicio', 1],
      ['Detecto riesgos con antelación y propongo medidas preventivas al equipo.', 'iniciativa_proactividad', 1],
      ['Los cambios de criterio de última hora me desmotivan y frenan mi trabajo.', 'orientacion_resultados', -1],
    ],
  },
  {
    contextTag: 'Integración y fiabilidad',
    consistencyGroup: 'cg_apoyo',
    stmts: [
      ['Dedico tiempo a orientar a nuevas incorporaciones para acelerar su adaptación.', 'trabajo_equipo', 1],
      ['Respondo con fiabilidad de las tareas asignadas aunque el contexto se complique.', 'autonomia_responsabilidad', 1],
      ['Resuelvo las dudas técnicas sobre la marcha sin comprobar la normativa vigente.', 'resolucion_problemas', -1],
    ],
  },
  {
    contextTag: 'Optimización de recursos',
    consistencyGroup: 'cg_iniciativa',
    stmts: [
      ['Propongo alternativas viables cuando surgen restricciones de medios o presupuesto.', 'iniciativa_proactividad', 1],
      ['Evalúo ventajas e inconvenientes con método antes de recomendar una solución.', 'resolucion_problemas', 1],
      ['Me limito a cubrir el expediente sin preocuparme por la excelencia del resultado.', 'orientacion_resultados', -1],
    ],
  },
  {
    contextTag: 'Criterio y mediación',
    consistencyGroup: 'cg_prioridades',
    stmts: [
      ['Establezco prioridades claras cuando confluyen varias solicitudes simultáneas.', 'autonomia_responsabilidad', 1],
      ['Fomento el diálogo respetuoso para resolver diferencias dentro del equipo.', 'trabajo_equipo', 1],
      ['Ante un desvío de plazo, suelo buscar excusas fuera de mi control.', 'adaptabilidad_servicio', -1],
    ],
  },
  {
    contextTag: 'Estándares y aprendizaje',
    consistencyGroup: 'cg_calidad',
    stmts: [
      ['Cumplo las normas de prevención y calidad de forma constante, sin atajos.', 'orientacion_resultados', 1],
      ['Incorporo las observaciones de mejora que me trasladan supervisores y compañeros.', 'adaptabilidad_servicio', 1],
      ['Aplazo el cierre documental de los trabajos hasta que me lo reclaman.', 'autonomia_responsabilidad', -1],
    ],
  },
  {
    contextTag: 'Serenidad operativa',
    consistencyGroup: 'cg_presion',
    stmts: [
      ['Conservo la serenidad y el enfoque lógico durante picos intensos de trabajo.', 'resolucion_problemas', 1],
      ['Doy un paso al frente para organizar actuaciones urgentes cuando hace falta.', 'iniciativa_proactividad', 1],
      ['Me desentiendo de la sobrecarga de mis compañeros mientras termine lo mío.', 'trabajo_equipo', -1],
    ],
  },

  // --- Bloques 25..60: Tríadas balanceadas de alta discriminación (elección entre fortalezas) ---
  {
    contextTag: 'Equilibrio calidad–equipo',
    stmts: [
      ['Aseguro que los objetivos cuantitativos del proyecto se alcancen dentro del plazo.', 'orientacion_resultados', 1],
      ['Promuevo un clima de confianza donde cada persona puede expresar sus dudas.', 'trabajo_equipo', 1],
      ['Investigo por mi cuenta nuevas técnicas aplicables a mi ámbito profesional.', 'iniciativa_proactividad', 1],
    ],
  },
  {
    contextTag: 'Resolución autónoma',
    stmts: [
      ['Contrasto varias fuentes de datos antes de emitir un diagnóstico técnico.', 'resolucion_problemas', 1],
      ['Organizo mi jornada con disciplina sin necesidad de recordatorios externos.', 'autonomia_responsabilidad', 1],
      ['Acepto desplazamientos o cambios de zona de trabajo con actitud positiva.', 'adaptabilidad_servicio', 1],
    ],
  },
  {
    contextTag: 'Seguimiento de obra',
    stmts: [
      ['Realizo un seguimiento periódico de indicadores para detectar desviaciones a tiempo.', 'orientacion_resultados', 1],
      ['Resuelvo conflictos técnicos buscando puntos de acuerdo entre distintas áreas.', 'trabajo_equipo', 1],
      ['Ajusto mi estilo de comunicación según el perfil técnico o administrativo del interlocutor.', 'adaptabilidad_servicio', 1],
    ],
  },
  {
    contextTag: 'Mejora continua',
    stmts: [
      ['Detecto oportunidades para ahorrar tiempo y materiales sin merma de calidad.', 'iniciativa_proactividad', 1],
      ['Sistematizo las lecciones aprendidas tras cada proyecto finalizado.', 'resolucion_problemas', 1],
      ['Mantengo el orden y la trazabilidad de todos los registros a mi cargo.', 'autonomia_responsabilidad', 1],
    ],
  },
  {
    contextTag: 'Emergencias medioambientales',
    stmts: [
      ['Me muestro disponible y flexible cuando surgen actuaciones urgentes de interés general.', 'adaptabilidad_servicio', 1],
      ['Coordino esfuerzos con otras brigadas o unidades para maximizar la eficacia.', 'trabajo_equipo', 1],
      ['Evalúo rápidamente los riesgos antes de autorizar una maniobra compleja.', 'resolucion_problemas', 1],
    ],
  },
  {
    contextTag: 'Compromiso personal',
    stmts: [
      ['Me responsabilizo de principio a fin de los encargos que acepto realizar.', 'autonomia_responsabilidad', 1],
      ['Establezco metas exigentes para mejorar progresivamente mi rendimiento.', 'orientacion_resultados', 1],
      ['Suelo perder la paciencia cuando una gestión administrativa tarda más de lo previsto.', 'adaptabilidad_servicio', -1],
    ],
  },
  {
    contextTag: 'Trabajo multidisciplinar',
    stmts: [
      ['Valoro la experiencia de perfiles distintos al mío para enriquecer el resultado.', 'trabajo_equipo', 1],
      ['Actúo con diligencia ante pequeños fallos antes de que escalen a incidencias graves.', 'iniciativa_proactividad', 1],
      ['A veces dejo tareas a medias cuando aparecen asuntos más interesantes.', 'orientacion_resultados', -1],
    ],
  },
  {
    contextTag: 'Criterio técnico',
    stmts: [
      ['Documentó con claridad las decisiones técnicas para facilitar futuras auditorías.', 'autonomia_responsabilidad', 1],
      ['Identifico patrones repetitivos en los errores para diseñar soluciones definitivas.', 'resolucion_problemas', 1],
      ['Me cuesta delegar o confiar en que otro compañero hará bien su parte.', 'trabajo_equipo', -1],
    ],
  },
  {
    contextTag: 'Enfoque al cliente público',
    stmts: [
      ['Me aseguro de comprender bien las necesidades reales de la Administración solicitante.', 'adaptabilidad_servicio', 1],
      ['Priorizo acciones con mayor impacto real en el cumplimiento de los hitos.', 'orientacion_resultados', 1],
      ['Prefiero no proponer cambios aunque vea claramente cómo mejorar un proceso.', 'iniciativa_proactividad', -1],
    ],
  },
  {
    contextTag: 'Toma de decisiones',
    stmts: [
      ['Asumo decisiones fundamentadas en mi ámbito sin trasladar cada detalle hacia arriba.', 'autonomia_responsabilidad', 1],
      ['Pido una segunda opinión técnica cuando una situación presenta incertidumbre alta.', 'resolucion_problemas', 1],
      ['Suelo posponer conversaciones incómodas con compañeros aunque afecten al trabajo.', 'trabajo_equipo', -1],
    ],
  },
  {
    contextTag: 'Ritmo de trabajo',
    stmts: [
      ['Mantengo un ritmo constante y productivo incluso en jornadas largas y exigentes.', 'orientacion_resultados', 1],
      ['Me adapto con naturalidad a trabajar tanto en oficina como en entornos rurales o de campo.', 'adaptabilidad_servicio', 1],
      ['Solo actúo sobre un problema cuando ya ha producido un retraso evidente.', 'iniciativa_proactividad', -1],
    ],
  },
  {
    contextTag: 'Comunicación interna',
    stmts: [
      ['Informo de forma clara y puntual sobre el avance real de las tareas asignadas.', 'autonomia_responsabilidad', 1],
      ['Escucho activamente las propuestas de los demás sin interrumpir ni prejuzgar.', 'trabajo_equipo', 1],
      ['Ante datos contradictorios, elijo el primero sin verificar su origen.', 'resolucion_problemas', -1],
    ],
  },
  {
    contextTag: 'Proactividad segura',
    stmts: [
      ['Planteo iniciativas de mejora respetando siempre los cauces y la normativa vigente.', 'iniciativa_proactividad', 1],
      ['Verifico que los entregables cumplan todas las especificaciones técnicas acordadas.', 'orientacion_resultados', 1],
      ['Me incomoda cambiar de compañero o de grupo de trabajo a mitad de proyecto.', 'adaptabilidad_servicio', -1],
    ],
  },
  {
    contextTag: 'Resolución colaborativa',
    stmts: [
      ['Convoco breves puestas en común cuando un obstáculo requiere visión conjunta.', 'trabajo_equipo', 1],
      ['Diseño planes de contingencia para las tareas críticas de un proyecto.', 'resolucion_problemas', 1],
      ['Dejo sin actualizar los partes de trabajo si nadie los revisa semanalmente.', 'autonomia_responsabilidad', -1],
    ],
  },
  {
    contextTag: 'Aprendizaje continuo',
    stmts: [
      ['Aprovecho los retos complejos como una oportunidad para ampliar mis competencias.', 'adaptabilidad_servicio', 1],
      ['Busco información adicional por iniciativa propia cuando desconozco un aspecto técnico.', 'iniciativa_proactividad', 1],
      ['Me conformo con entregar un trabajo aceptable aunque sé que podría quedar mucho mejor.', 'orientacion_resultados', -1],
    ],
  },
  {
    contextTag: 'Fiabilidad en equipo',
    stmts: [
      ['Cumplo escrupulosamente los horarios y compromisos acordados con mis compañeros.', 'autonomia_responsabilidad', 1],
      ['Ofrezco apoyo proactivo cuando veo a un compañero saturado de trabajo.', 'trabajo_equipo', 1],
      ['Evito analizar incidencias complejas por temor a equivocarme en el diagnóstico.', 'resolucion_problemas', -1],
    ],
  },
  {
    contextTag: 'Eficiencia operativa',
    stmts: [
      ['Optimizo mi método de trabajo para entregar mayor calidad en el mismo tiempo.', 'orientacion_resultados', 1],
      ['Presento propuestas concretas acompañadas de su viabilidad práctica, no solo quejas.', 'iniciativa_proactividad', 1],
      ['Me muestro inflexible ante procedimientos nuevos que sustituyen mi forma habitual.', 'adaptabilidad_servicio', -1],
    ],
  },
  {
    contextTag: 'Rigurosidad documental',
    stmts: [
      ['Compruebo la coherencia entre planos, mediciones y memorias antes de aprobarlos.', 'resolucion_problemas', 1],
      ['Asumo las consecuencias de mis decisiones profesionales con integridad.', 'autonomia_responsabilidad', 1],
      ['Prefiero guardarme mis trucos de trabajo para destacar individualmente.', 'trabajo_equipo', -1],
    ],
  },
  {
    contextTag: 'Orientación ciudadana',
    stmts: [
      ['Tengo presente el impacto ambiental y social de las actuaciones que realizo.', 'adaptabilidad_servicio', 1],
      ['Me esfuerzo por cerrar cada fase del proyecto cumpliendo presupuesto y calendario.', 'orientacion_resultados', 1],
      ['Rara vez sugiero mejoras si el sistema actual funciona aunque sea lento.', 'iniciativa_proactividad', -1],
    ],
  },
  {
    contextTag: 'Coordinación transversal',
    stmts: [
      ['Alineo mis objetivos personales con las metas globales del equipo y la empresa.', 'trabajo_equipo', 1],
      ['Analizo las incidencias desde varias perspectivas antes de descartar hipótesis.', 'resolucion_problemas', 1],
      ['Necesito que me recuerden con frecuencia qué tarea debo abordar a continuación.', 'autonomia_responsabilidad', -1],
    ],
  },
  {
    contextTag: 'Actitud constructiva',
    stmts: [
      ['Mantengo una actitud positiva y resolutiva incluso cuando el proyecto atraviesa dificultades.', 'adaptabilidad_servicio', 1],
      ['Tomo la iniciativa para investigar soluciones cuando aparece una tecnología nueva.', 'iniciativa_proactividad', 1],
      ['Tiendo a dispersarme cuando trabajo en proyectos de larga duración.', 'orientacion_resultados', -1],
    ],
  },
  {
    contextTag: 'Supervisión propia',
    stmts: [
      ['Utilizo listas de verificación propias para no pasar por alto ningún requisito.', 'autonomia_responsabilidad', 1],
      ['Establezco indicadores claros para comprobar si el trabajo avanza al ritmo adecuado.', 'orientacion_resultados', 1],
      ['Si detecto un error en el trabajo de otro equipo, prefiero no avisar para evitar roces.', 'trabajo_equipo', -1],
    ],
  },
  {
    contextTag: 'Diagnóstico ágil',
    stmts: [
      ['Priorizo las causas más probables para acortar el tiempo de resolución de averías.', 'resolucion_problemas', 1],
      ['Pongo el bien común del proyecto por delante del lucimiento personal.', 'trabajo_equipo', 1],
      ['Me cuesta adaptarme cuando un cliente cambia el alcance de un encargo.', 'adaptabilidad_servicio', -1],
    ],
  },
  {
    contextTag: 'Autonomía con criterio',
    stmts: [
      ['Avanzo de forma independiente en mis tareas y consulto en los puntos clave de decisión.', 'autonomia_responsabilidad', 1],
      ['Identifico mejoras en la coordinación diaria y las propongo en las reuniones.', 'iniciativa_proactividad', 1],
      ['Suelo tomar decisiones precipitadas sin revisar toda la información disponible.', 'resolucion_problemas', -1],
    ],
  },
  {
    contextTag: 'Resiliencia laboral',
    stmts: [
      ['Reacciono con flexibilidad y serenidad ante cambios imprevistos de calendario.', 'adaptabilidad_servicio', 1],
      ['Persisto con constancia hasta completar las tareas difíciles sin abandonarlas.', 'orientacion_resultados', 1],
      ['Me cuesta integrar las aportaciones de compañeros con menos experiencia.', 'trabajo_equipo', -1],
    ],
  },
  {
    contextTag: 'Gestión del conocimiento',
    stmts: [
      ['Creo guías o plantillas útiles para que todo el equipo trabaje con el mismo estándar.', 'iniciativa_proactividad', 1],
      ['Verifico la fiabilidad de las fuentes antes de basar un informe en ellas.', 'resolucion_problemas', 1],
      ['Cumplo los plazos solo cuando hay una supervisión directa encima.', 'autonomia_responsabilidad', -1],
    ],
  },
  {
    contextTag: 'Compromiso de equipo',
    stmts: [
      ['Reconozco el mérito y el esfuerzo de mis compañeros cuando logramos un buen resultado.', 'trabajo_equipo', 1],
      ['Mantengo el foco en los objetivos prioritarios sin perder tiempo en tareas accesorias.', 'orientacion_resultados', 1],
      ['Me resisto a asumir funciones diferentes a las que realizaba anteriormente.', 'adaptabilidad_servicio', -1],
    ],
  },
  {
    contextTag: 'Rigor y servicio',
    stmts: [
      ['Respondo con agilidad y rigor a las consultas de otras unidades administrativas.', 'adaptabilidad_servicio', 1],
      ['Asumo con seriedad la custodia y el buen uso de los equipos y vehículos asignados.', 'autonomia_responsabilidad', 1],
      ['Espero a que alguien me indique qué hacer cuando termino antes mis tareas.', 'iniciativa_proactividad', -1],
    ],
  },
  {
    contextTag: 'Resolución estructurada',
    stmts: [
      ['Uso criterios objetivos y medibles para comparar diferentes alternativas técnicas.', 'resolucion_problemas', 1],
      ['Me aseguro de cerrar los compromisos pendientes antes de iniciar nuevos frentes.', 'orientacion_resultados', 1],
      ['Me cuesta ceder en mis posturas durante un debate técnico en grupo.', 'trabajo_equipo', -1],
    ],
  },
  {
    contextTag: 'Anticipación operativa',
    stmts: [
      ['Reviso con antelación los materiales y permisos necesarios antes de iniciar un trabajo.', 'iniciativa_proactividad', 1],
      ['Colaboro activamente para mantener un ambiente laboral respetuoso y productivo.', 'trabajo_equipo', 1],
      ['Ante una carga elevada de trabajo, descuido la calidad para entregar rápido.', 'orientacion_resultados', -1],
    ],
  },
  {
    contextTag: 'Ética y fiabilidad',
    stmts: [
      ['Cumplo las normas internas y confidencialidad con la misma exigencia con o sin testigos.', 'autonomia_responsabilidad', 1],
      ['Me adapto con respeto a las particularidades culturales y territoriales de cada destino.', 'adaptabilidad_servicio', 1],
      ['Cuando un problema se repite, aplico parches rápidos sin investigar su origen.', 'resolucion_problemas', -1],
    ],
  },
  {
    contextTag: 'Productividad sostenible',
    stmts: [
      ['Planifico descansos y bloques de concentración para sostener un alto rendimiento diario.', 'orientacion_resultados', 1],
      ['Sugiero ajustes realistas cuando detecto que un cronograma no es viable.', 'iniciativa_proactividad', 1],
      ['Me desentiendo de los acuerdos del grupo si no coinciden al 100% con mi opinión.', 'trabajo_equipo', -1],
    ],
  },
  {
    contextTag: 'Precisión bajo cambio',
    stmts: [
      ['Evalúo con rigor cómo afecta un cambio normativo a los expedientes en curso.', 'resolucion_problemas', 1],
      ['Acepto con buena disposición reasignaciones temporales para cubrir picos de demanda.', 'adaptabilidad_servicio', 1],
      ['A menudo olvido hacer seguimiento a las tareas que delego o solicito a terceros.', 'autonomia_responsabilidad', -1],
    ],
  },
  {
    contextTag: 'Liderazgo colaborativo',
    stmts: [
      ['Animo a que todos participen y aporten ideas cuando abordamos un reto nuevo.', 'trabajo_equipo', 1],
      ['Tomo la iniciativa para recopilar datos que aclaren una situación confusa.', 'iniciativa_proactividad', 1],
      ['Postergo el inicio de las tareas más complejas porque me generan pereza.', 'orientacion_resultados', -1],
    ],
  },
  {
    contextTag: 'Responsabilidad final',
    stmts: [
      ['Hago una revisión final completa para entregar informes claros y sin errores.', 'orientacion_resultados', 1],
      ['Organizo mis archivos y tareas de modo que cualquier compañero pueda continuar si falto.', 'autonomia_responsabilidad', 1],
      ['Suelo reaccionar a la defensiva cuando me señalan un aspecto mejorable.', 'adaptabilidad_servicio', -1],
    ],
  },
  {
    contextTag: 'Criterio integral',
    stmts: [
      ['Combino análisis técnico y sentido común para resolver problemas prácticos en obra.', 'resolucion_problemas', 1],
      ['Busco siempre soluciones que beneficien al equipo y al servicio público en conjunto.', 'trabajo_equipo', 1],
      ['Me muestro pasivo ante oportunidades de mejorar nuestra organización diaria.', 'iniciativa_proactividad', -1],
    ],
  },
];

// Clean tiny accent typo in block 32 ("Documentó" -> "Documento")
export const TRAGSA_COMPETENCY_TRIADS: CompetencyTriad[] = RAW_TRIADS.map((raw, idx) => ({
  id: `comp_triad_${String(idx + 1).padStart(2, '0')}`,
  blockNumber: idx + 1,
  consistencyGroup: raw.consistencyGroup,
  contextTag: raw.contextTag,
  statements: [
    {
      id: 'A',
      text: raw.stmts[0][0].replace('Documentó con claridad', 'Documento con claridad'),
      competency: raw.stmts[0][1],
      polarity: raw.stmts[0][2],
    },
    {
      id: 'B',
      text: raw.stmts[1][0],
      competency: raw.stmts[1][1],
      polarity: raw.stmts[1][2],
    },
    {
      id: 'C',
      text: raw.stmts[2][0],
      competency: raw.stmts[2][1],
      polarity: raw.stmts[2][2],
    },
  ],
}));
