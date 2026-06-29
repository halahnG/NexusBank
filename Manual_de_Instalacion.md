# Manual de Instalación - Sistema NexusBank

Este documento técnico detalla los pasos necesarios para instalar, configurar y ejecutar el sistema NexusBank en un entorno local. El procedimiento está diseñado para asegurar un despliegue exitoso, claro y sin fricciones.

## 1. Requisitos Previos

Antes de comenzar con la instalación, asegúrese de contar con las siguientes herramientas instaladas en su equipo:

- **Node.js**: Entorno de ejecución para JavaScript (Se requiere la versión 14.x o superior). Puede descargarlo desde el [sitio oficial de Node.js](https://nodejs.org/).
- **npm (Node Package Manager)**: Gestor de paquetes que se instala de manera predeterminada junto con Node.js.
- **Navegador Web**: Un navegador moderno y actualizado (Google Chrome, Mozilla Firefox, Microsoft Edge o Safari).
- **Git** (Opcional): Para clonar el repositorio desde la línea de comandos. Si no cuenta con Git, puede descargar el código en formato comprimido `.zip`.

Para verificar que Node.js y npm están correctamente instalados, abra una terminal (Símbolo del sistema, PowerShell o Terminal de macOS/Linux) y ejecute los siguientes comandos:
```bash
node -v
npm -v
```
*(Ambos comandos deberían devolver el número de versión instalada).*

## 2. Descarga y Preparación

1. **Obtener el código fuente**:
   Si tiene Git instalado, clone el repositorio utilizando el siguiente comando:
   ```bash
   git clone <URL_DEL_REPOSITORIO>
   ```
   *Alternativa*: Descargue el archivo `.zip` del proyecto desde su fuente y extráigalo en un directorio accesible de su equipo.

2. **Acceder al directorio del proyecto**:
   Desde su terminal, navegue hasta la carpeta raíz donde se extrajo o clonó el proyecto:
   ```bash
   cd ruta/hacia/Banco
   ```

3. **Instalar las dependencias**:
   Una vez dentro del directorio del proyecto, ejecute npm para descargar e instalar todas las librerías necesarias (como `express` y `sqlite3`):
   ```bash
   npm install
   ```

## 3. Configuración de Base de Datos

El sistema NexusBank utiliza **SQLite**, una base de datos relacional incrustada que no requiere la instalación ni administración de un motor externo.

**Importante:** No es necesario ejecutar ningún script SQL de forma manual.
El sistema está configurado para auto-inicializarse. Al levantar el servidor por primera vez, la aplicación creará automáticamente el archivo de la base de datos (`bank.sqlite`), estructurará las tablas correspondientes y las poblará con datos iniciales (usuarios y transacciones de prueba).

## 4. Ejecución

Con el entorno preparado y las dependencias instaladas, proceda a arrancar el servidor backend:

1. En su terminal, ejecute el comando de inicio:
   ```bash
   npm start
   ```
2. Debería visualizar en la consola mensajes confirmando que el sistema está operando correctamente:
   ```
   Server running at http://localhost:3000
   Connected to the SQLite database.
   ```
3. Abra su navegador web e ingrese a la siguiente dirección:
   [http://localhost:3000](http://localhost:3000)
4. Para interactuar con el sistema, utilice las siguientes credenciales de prueba:
   - **Usuario:** `demo`
   - **Contraseña:** `1234`

## 5. Solución de Problemas Comunes

A continuación se presentan soluciones para posibles incidentes durante la instalación:

### Error: El puerto 3000 ya está en uso (`EADDRINUSE: address already in use :::3000`)
Este error significa que otra aplicación (o instancia anterior del servidor) está ocupando el puerto de red necesario.
**Solución**:
- Cierre otras ventanas de terminal que puedan estar ejecutando procesos de Node.js.
- Como alternativa, abra el archivo `server.js` con un editor de código, busque la línea `const PORT = 3000;` y modifíquela por un puerto diferente (ej. `3001` o `8080`).

### Error: Falta de paquetes o módulos (`Error: Cannot find module 'express'`)
Indica que las dependencias no se instalaron correctamente.
**Solución**:
- Asegúrese de que su terminal esté ubicada en la misma ruta donde se encuentra el archivo `package.json`.
- Ejecute nuevamente el comando `npm install`.
- Si el fallo persiste, elimine la carpeta `node_modules` y el archivo `package-lock.json`, y vuelva a intentar la instalación con `npm install`.

### Error de permisos o acceso denegado
Puede ocurrir si su usuario carece de privilegios para crear archivos o instalar paquetes.
**Solución**:
- En Windows: Ejecute la terminal como "Administrador" e intente de nuevo.
- En macOS/Linux: Asegúrese de tener permisos en el directorio actual o anteceda `sudo` al comando (`sudo npm install`) sólo si es estrictamente necesario.
