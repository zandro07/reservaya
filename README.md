# ReservaYa · Sabores del Rímac

Aplicación web para gestionar **reservas de mesas en tiempo real** de un restaurante, sin duplicaciones ni choques de horario.
Tiene la vista del **cliente** (ver disponibilidad y reservar) y la del **administrador** (agenda con arrastrar y soltar, reportes y monitoreo).

> Proyecto académico — IDAT · Desarrollo de Sistemas de Información · Examen final
> Integrante: **Sandro Camacho**

![Panel del administrador](docs/capturas/d-admin.png)

---

## 1. Novedades de la versión 2 (examen final)

| Criterio | Qué se implementó |
|---|---|
| Interacciones avanzadas | Arrastrar y soltar reservas en la agenda (verde = se puede, rojo = choque), "Deshacer" al cancelar o mover, copiar código, agregar al calendario (.ics), esqueletos de carga, indicador de conexión en vivo |
| Estado avanzado | `useReducer` + Context API con **dos contextos** (datos y acciones) para evitar renders innecesarios |
| APIs en tiempo real | **Cloud Firestore** (`onSnapshot`): lo que hace un dispositivo aparece al instante en los demás. APIs externas: **Open-Meteo** (clima → sugiere Salón o Terraza) y **Nager.Date** (feriados del Perú en el calendario) |
| Reportes del administrador | 4 reportes con gráficos y exportación a CSV: ocupación por día, horas punta, cancelaciones y no-shows, mesas/zonas/canal |
| Optimización | `React.memo`, `useCallback`, `useMemo`, `useDeferredValue`, carga diferida de páginas (`React.lazy` + `Suspense`), librerías en archivos separados |
| Pruebas | **Jest + React Testing Library**: lógica, reducer, APIs, componentes y flujo completo de reserva, con reporte de cobertura |
| Mantenimiento | **GitHub Actions** (lint → pruebas → build → despliegue en GitHub Pages), **Dependabot** semanal, **monitoreo** de errores y Web Vitals (LCP, CLS, INP) con `ErrorBoundary` |

## 2. Funcionalidades

**Cliente**
- Asistente de reserva en 4 pasos: fecha → horario y mesa → datos → confirmación.
- Horarios con estado real (*Disponible*, *Quedan N*, *Lleno*, *Pasado*) y plano de mesas por zona.
- Pronóstico del clima del día elegido y zona recomendada; feriados marcados en el calendario.
- Código de reserva (con botón copiar), archivo para agregar al calendario y sección **Mis reservas** para cancelar (con "Deshacer").

| Inicio | Horario, mesa y clima | Móvil |
|---|---|---|
| ![](docs/capturas/d-inicio.png) | ![](docs/capturas/d-paso2.png) | ![](docs/capturas/m-paso2.png) |

**Administrador** (`/admin`, PIN demo **2468**)
- Indicadores del día, calendario con reservas por día y feriados, agenda mesas × horas.
- **Arrastrar y soltar** un bloque para cambiar mesa u hora; validación al instante.
- Estados: *Llegó*, *Finalizar*, *Editar*, *Cancelar* y *No asistió* (después de 15 min de tolerancia).
- **Reportes** (pestaña Reportes) con periodo de 7 días, 30 días o próximos 14 días.
- **Mesas y ajustes**: activar/agregar mesas, reglas de reserva y **Estado del sistema** (conexión, Web Vitals, errores).

![Reportes del administrador](docs/capturas/d-reportes.png)

## 3. Tecnologías

| Herramienta | Uso |
|---|---|
| Vite 7 | Servidor de desarrollo y build optimizado |
| React 19 + JSX | Componentes reutilizables y hooks |
| React Router 7 | Navegación (SPA) y ruta protegida del administrador |
| Framer Motion | Transiciones, microinteracciones, gestos y arrastrar y soltar |
| Firebase (Cloud Firestore) | Base de datos en la nube con sincronización en tiempo real y caché sin conexión |
| Open-Meteo / Nager.Date | APIs públicas de clima y feriados |
| Jest + Testing Library | Pruebas unitarias y de integración |
| ESLint | Calidad de código y reglas de hooks |
| GitHub Actions + Dependabot | CI/CD y actualización de dependencias |

## 4. Instalación y ejecución

Requisitos: **Node.js 20.19 o superior** (`node -v`) y npm 10+.

```bash
git clone https://github.com/<usuario>/reservaya.git
cd reservaya
npm install
npm run dev
```

Abrir **http://localhost:5173**. Sin configurar nada, la app funciona en **modo local** (los datos se guardan en el navegador y se sincronizan entre pestañas).

> ⚠️ No abras `index.html` con doble clic (se ve en blanco): siempre usa `npm run dev`.

### Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Versión de producción en `dist/` |
| `npm run preview` | Sirve la build de producción |
| `npm run lint` | Revisa el código con ESLint |
| `npm test` | Ejecuta las pruebas con Jest |
| `npm run test:ci` | Pruebas + reporte de cobertura (`coverage/`) |
| `npm run verificar` | Lint + pruebas + build (lo mismo que hace el CI) |

## 5. Conectar Firebase (tiempo real entre dispositivos)

1. Entrar a https://console.firebase.google.com con una cuenta de Google → **Agregar proyecto** (plan gratuito Spark).
2. **Compilación → Firestore Database → Crear base de datos** → ubicación `southamerica-east1` (São Paulo) → modo producción.
3. En **Reglas**, pegar el contenido de [`firestore.rules`](firestore.rules) y **Publicar**.
4. **Configuración del proyecto → Tus apps → Web (`</>`)** → registrar la app y copiar el objeto `firebaseConfig`.
5. Copiar `.env.example` como `.env` y pegar los valores. Reiniciar `npm run dev`.

> Este repositorio ya trae `.env.production` con la configuración del proyecto `reservaya-sabores-rimac`. Las claves web de Firebase son públicas por diseño (viajan en el JavaScript del navegador); la protección de los datos está en las reglas de Firestore.

La primera vez que se abre la app, la base de datos se llena con los datos de demostración. El panel muestra **"Firebase · En línea"**. Para probar el tiempo real: abrir el panel en la PC y reservar desde el celular (`npm run dev -- --host`).

El despliegue automático (GitHub Actions) usa `.env.production`, así la versión publicada ya funciona con Firebase en tiempo real.

## 6. Pruebas automatizadas

```bash
npm test          # todas las pruebas
npm run test:ci   # con cobertura
```

| Archivo | Qué prueba |
|---|---|
| `utils/reservas.test.js` | Choques de horario, duplicados, validación, tolerancia (no-show) |
| `utils/reportes.test.js` | Los 4 reportes y la exportación CSV |
| `context/reservasReducer.test.js` | Cada acción del reducer e inmutabilidad |
| `context/ReservasProvider.test.jsx` | Estado global, rechazo de choques y **actualización en tiempo real** |
| `servicios/apis.test.js` | APIs de clima y feriados (con `fetch` simulado), caché y respaldo sin internet |
| `servicios/fuentes.test.js` | Fuentes de datos y monitoreo |
| `components/componentes.test.jsx` | Selector de horarios, plano de mesas, lista, gráficos y ErrorBoundary |
| `pages/paginas.test.jsx` | **Flujo completo de reserva**, Mis reservas con "Deshacer" y los 4 reportes |

## 7. CI/CD y mantenimiento

- `.github/workflows/ci.yml`: en cada push o pull request ejecuta **lint → pruebas con cobertura → build**. Si todo pasa en `main`, **publica en GitHub Pages** (*Settings → Pages → Source: GitHub Actions*).
- `.github/dependabot.yml`: revisa dependencias cada semana y abre pull requests que pasan por el mismo CI.
- Monitoreo: `servicios/monitoreo.js` registra errores (`window.onerror`, promesas, `ErrorBoundary`) y Web Vitals; con Firebase los errores se guardan en la colección `monitoreo`.

## 8. Estructura

```
src/
├── components/            # Calendario, AgendaDia (arrastrar y soltar), ListaReservas, MapaMesas,
│   ├── admin/             # PanelAjustes, EstadoSistema (monitoreo)
│   ├── graficos/          # GraficoBarras, GraficoBarrasH, GraficoDona (sin librerías)
│   └── ui/                # Boton, Modal, Toast (con Deshacer), Esqueleto, Icono…
├── context/               # reservasReducer (useReducer) + ReservasProvider + contextos
├── hooks/                 # useApisExternas (clima, feriados), useLocalStorage, useAhora
├── pages/                 # Inicio, Reservar, MisReservas, AdminLogin, AdminPanel
│   └── admin/Reportes.jsx # 4 reportes (carga diferida)
├── servicios/             # fuenteFirebase, fuenteLocal, fuenteMemoria, apis, monitoreo, entorno
├── utils/                 # fechas, reservas (reglas de negocio), reportes
├── data/seed.js           # restaurante ficticio + 30 días de historial
└── pruebas/               # utilidades para las pruebas
```

## 9. Uso de hooks

| Hook | Dónde | Para qué |
|---|---|---|
| `useReducer` | `ReservasProvider` | Estado global con acciones (sincronizar, guardar, cambiar estado…) |
| `useContext` | `useEstadoReservas`, `useAccionesReservas`, `useToast` | Compartir datos y acciones sin pasar props |
| `useEffect` | Provider, APIs, Modal, AdminPanel, Calendario | Suscripción en tiempo real, peticiones a APIs, teclado, avisos de reservas nuevas |
| `useMemo` | Reportes, AdminPanel, Reservar | Recalcular reportes y disponibilidad solo cuando cambian los datos |
| `useCallback` | Acciones del Provider, AgendaDia, Reservar | Funciones estables para los componentes con `React.memo` |
| `useDeferredValue` | ListaReservas | El buscador responde al instante aunque haya muchas reservas |
| `useRef` | Provider, AgendaDia, Modal | Último estado sin re-render, arrastre, devolver el foco |
| `lazy` + `Suspense` | App, AdminPanel | Descargar páginas y reportes solo cuando se usan |

## 10. Limitaciones

- El PIN del administrador es demostrativo; en producción se usaría Firebase Authentication con rol de administrador.
- La validación de choques se hace en el navegador con datos en tiempo real y las reglas de Firestore validan la forma de los datos; para un restaurante grande se usaría una transacción en Cloud Functions.
- El pronóstico del clima solo existe para los próximos 16 días.
