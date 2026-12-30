# Rotaciones de Colchón 3D

Aplicación web interactiva en 3D para visualizar, registrar y llevar el control de las rotaciones y volteos de un colchón de **2 caras**, asegurando un desgaste uniforme y recordando siempre qué movimiento corresponde hacer la próxima vez.

**Demo en vivo:** https://romina-aguilera.github.io/Rotaciones_Colchon/

---

## Funcionalidades

* **Comparativa 3D lado a lado:**
  * **Izquierda (`ANTERIOR GUARDADO`):** muestra la última posición guardada del colchón con sus referencias de personas y almohadas (o un aviso *"NO HAY CAMBIO DISPONIBLE"* si aún no hay registros).
  * **Derecha (`NUEVO CAMBIO`):** colchón interactivo donde puedes previsualizar cada rotación antes de guardarla.
* **Botonera visual de giros:**
  * **Girar 180°** (`Cabecera ↔ Pies`): gira en plano sin cambiar de cara.
  * **Voltear costado** (`Cara 1 ↔ Cara 2`): da vuelta el colchón de costado.
  * **Voltear largo** (`Cara + Cabecera`): voltea de cabeza a pies cambiando cara y cabecera.
  * **Reiniciar:** vuelve a la última posición guardada (o a la inicial si aún no hay historial) y re-encuadra la cámara.
* **Guardado y cálculo automático del próximo giro:**
  * Al guardar una rotación se registra la fecha, una nota opcional, la frecuencia elegida (`1`, `2`, `3` o `6` meses) y se calcula automáticamente **cuándo toca el próximo cambio y qué giro corresponde hacer**.
* **Historial persistente (`localStorage`):**
  * Panel lateral con el resumen del **Próximo cambio** (fecha, días restantes y movimiento sugerido) y el listado de rotaciones guardadas.
  * Al recargar o volver a abrir la app, el colchón conserva la última posición guardada en el navegador.
* **Guía de recomendaciones:**
  * Pop-up con el **ciclo visual de 4 pasos** para colchones de 2 caras, frecuencias recomendadas y buenas prácticas de cuidado.
* **Diseño responsivo:**
  * Adaptado para escritorio, tablet y celular (grilla táctil inferior y encuadre 3D dinámico).

---

## Tecnologías

* [Three.js](https://threejs.org/) — Renderizado 3D, iluminación, sombras y controles orbitales.
* [Vite](https://vitejs.dev/) — Entorno de desarrollo y empaquetado de producción.
* **HTML5 / CSS3 / JavaScript (ES Modules)** — Interfaz ligera sin frameworks pesados.
* **localStorage** — Persistencia local del historial y la última posición guardada.
* **GitHub Actions + GitHub Pages** — Build y despliegue continuo.

---

## Estructura del proyecto

```text
.
├── .github/workflows/
│   └── deploy.yml                # Workflow de deploy automático a GitHub Pages
├── index.html                    # Estructura principal, modales y controles
├── package.json                  # Dependencias y scripts de Vite
├── vite.config.js                # Configuración de Vite
└── src/
    ├── main.js                   # Escena 3D, cámara, eventos e integración de UI
    ├── style.css                 # Estilos generales, modales, drawer y responsive
    ├── scene/
    │   ├── createMattress.js     # Modelo 3D del colchón (Cara 1/2), almohadas y etiquetas
    │   ├── createPerson.js       # Figuras de referencia sobre el colchón
    │   └── rotationController.js # Animación de rotaciones con cuaterniones
    └── state/
        └── storage.js            # Persistencia en localStorage, fechas y cálculo de ciclo
```

---

## Instalación y ejecución local

Requisitos previos: **Node.js 18+** y **npm**.

```bash
# 1. Clonar el repositorio
git clone https://github.com/Romina-Aguilera/Rotaciones_Colchon.git
cd Rotaciones_Colchon

# 2. Instalar dependencias
npm install

# 3. Iniciar servidor de desarrollo
npm run dev
```

Otros comandos útiles:

```bash
# Generar build de producción en dist/
npm run build

# Previsualizar el build de producción localmente
npm run preview
```

---

## Despliegue

El proyecto se despliega automáticamente en **GitHub Pages** mediante [.github/workflows/deploy.yml](.github/workflows/deploy.yml) cada vez que se realiza un `push` a la rama `main`.

---

## Contribuidores

* **Romina Aguilera** ([@Romina-Aguilera](https://github.com/Romina-Aguilera)) — Autora y desarrollo principal.
* **Antigravity** (Google DeepMind) — Asistencia en desarrollo, interfaz y documentación con IA.
