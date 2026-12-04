# Party Purse And Parchment

Quiero desarrollar una aplicación web privada para gestionar una campaña de Dungeons & Dragons entre un grupo de amigos.

Objetivo:

Crear una web con estética medieval fantástica, inspirada en los libros de D&D, los juegos de rol clásicos y los RPG de fantasía. No es una web comercial, sino una herramienta privada para gestionar nuestra campaña.

Diseño:

Interfaz elegante, medieval y fantástica.

Colores oscuros, tonos marrones, dorados y pergamino.

Tipografía de fantasía, pero fácil de leer.

Diseño responsive para ordenador, tablet y móvil.

Navegación sencilla mediante un menú lateral.

Funcionalidades principales:

PANEL PRINCIPAL

Nombre y descripción de la campaña.

Número de jugadores.

Oro total del grupo.

Resumen del inventario.

Últimos movimientos y modificaciones.

JUGADORES Y PERSONAJES

Crear personajes.

Nombre del personaje y nombre del jugador.

Raza, clase, nivel y descripción.

Dinero individual.

Inventario individual.

Posibilidad de editar los personajes.

INVENTARIO

Inventario individual de cada personaje.

Inventario compartido del grupo.

Añadir y eliminar objetos.

Editar cantidades.

Categorías: armas, armaduras, pociones, objetos mágicos, materiales y otros.

Nombre, descripción, cantidad, peso y valor de cada objeto.

Poder transferir objetos entre personajes.

ECONOMÍA

Gestionar monedas de oro, plata y cobre.

Dinero individual de cada personaje.

Tesoro compartido.

Registrar compras, ventas, recompensas y gastos.

Cada operación debe actualizar automáticamente el dinero correspondiente.

Historial de transacciones.

DIARIO DE CAMPAÑA

Registrar sesiones.

Añadir resúmenes.

Registrar misiones activas y completadas.

Guardar NPC y lugares importantes.

USUARIOS Y PERMISOS

Sistema de inicio de sesión.

Acceso privado mediante invitación.

Los jugadores pueden consultar y modificar sus propios personajes.

Los jugadores pueden realizar operaciones sobre el inventario compartido.

El Dungeon Master tendrá permisos de administrador.

Los datos deben estar guardados en una base de datos real y compartida entre todos los usuarios.

Requisitos técnicos:

Utilizar Supabase para la base de datos y autenticación.

Los cambios deben sincronizarse entre los usuarios.

Implementar permisos de acceso seguros.

No utilizar datos ficticios como almacenamiento definitivo.

Preparar una estructura que permita añadir nuevas funcionalidades en el futuro.

Primero quiero que diseñes y construyas la estructura general de la aplicación, con una interfaz visual completa y una base de datos funcional.

No añadas funcionalidades innecesarias ni sistemas de pago. Es una herramienta privada y gratuita para un grupo de amigos.

Antes de realizar cambios importantes en la arquitectura, explícame qué vas a modificar.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/3ccc7aeb-b620-5fbd-9df5-f239f8081255).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
