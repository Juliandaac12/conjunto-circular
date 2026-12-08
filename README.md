# Conjunto Circular (MVP v2)

## 1. Supabase
1. Crear un proyecto en supabase.com.
2. SQL Editor: pegar y ejecutar `supabase/schema.sql` (una sola vez).
3. Authentication: desactivar la confirmación por correo (solo para pruebas).
4. Authentication > Users: crear `admin@prueba.com` y `equipo@prueba.com` con contraseña.
5. SQL Editor:
```sql
insert into conjuntos(nombre,direccion) values('Conjunto de prueba','Bogotá');
update perfiles set rol='administrador', conjunto_id=(select min(id) from conjuntos) where id=(select id from auth.users where email='admin@prueba.com');
update perfiles set rol='equipo' where id=(select id from auth.users where email='equipo@prueba.com');
```

## 2. En local (VS Code, Node.js LTS)
Copiar `.env.example` como `.env`, poner la URL y la clave pública (anon o publishable). Nunca la secreta.

    npm install
    npm run dev

## 3. Vercel
Subir a GitHub, importar en vercel.com (framework Vite), agregar las dos variables y desplegar.

## No incluido
Clasificación o resumen con IA, informe mensual en PDF y aviso por Gmail.
