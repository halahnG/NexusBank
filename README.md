# NexusBank

## Descripción del Proyecto
NexusBank es un prototipo funcional web de un sistema bancario moderno y premium. Este proyecto nace con el objetivo de realizar un rediseño completo de la experiencia de usuario (UX), simplificando procesos financieros complejos a través de una interfaz altamente intuitiva y estéticamente agradable (utilizando principios de Design Thinking y diseño Glassmorphic).

## Tecnologías Utilizadas
El proyecto ha sido desarrollado utilizando un stack tecnológico moderno, robusto y eficiente:
- **Frontend:** HTML5, CSS3, JavaScript (ES6+)
- **Backend:** Node.js, Express.js
- **Base de Datos:** SQLite

## Instrucciones de Instalación
Para obtener una copia local del proyecto y configurar el entorno de desarrollo, sigue estos pasos:

1. Clona este repositorio en tu máquina local:
   ```bash
   git clone <URL_DEL_REPOSITORIO>
   ```
2. Navega al directorio raíz del proyecto:
   ```bash
   cd Banco
   ```
3. Instala las dependencias necesarias mediante npm:
   ```bash
   npm install
   ```

## Uso
Una vez instaladas las dependencias, puedes ejecutar la aplicación localmente:

1. Inicia el servidor de desarrollo:
   ```bash
   npm start
   ```
   *(Nota: La base de datos y sus datos semilla se crearán de forma automática al iniciar el servidor por primera vez).*
2. Abre tu navegador web de preferencia y dirígete a:
   `http://localhost:3000`
3. Puedes utilizar las credenciales de prueba preconfiguradas para iniciar sesión (Usuario: `demo`, Contraseña: `1234`).

## Estructura del Proyecto
```text
Banco/
├── public/                # Archivos estáticos del frontend (HTML, CSS, JS, imágenes)
│   ├── css/               # Estilos globales y específicos
│   ├── js/                # Lógica del cliente (ej. dashboard.js)
│   └── index.html         # Punto de entrada de la aplicación
├── node_modules/          # Dependencias instaladas por npm
├── server.js              # Archivo principal del servidor Express
├── database.js            # Lógica de conexión y configuración de SQLite
├── package.json           # Manifiesto del proyecto y scripts de npm
└── README.md              # Documentación principal del proyecto
```

## Créditos
Este software ha sido desarrollado como un proyecto académico para la asignatura de **Tecnologías Humanizadas**.
