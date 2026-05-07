# 🔐 T9 - JWT Avançat + Jerarquia de Rols

API REST amb Node.js + Express + MongoDB que implementa:
- **JWT Tokens Avançats** (Access 15min + Refresh 7 dies)
- **Jerarquia de Rols** (SUPER_ADMIN > ADMIN > MANAGER > USER > VIEWER)
- **Delegació de Permisos** temporals
- **Auditoria Avançada**
- **Rate Limiting per rol**
- **Logout segur amb blacklist**

---

## 🚀 Instal·lació i execució

```bash
# 1. Instal·lar dependències
npm install

# 2. Configurar variables d'entorn
cp .env.example .env
# Edita .env amb la teva URI de MongoDB i secrets JWT

# 3. Iniciar servidor (els seeds s'executen automàticament)
npm run dev
```

---

## ⚙️ Variables d'entorn (.env)

| Variable | Descripció | Default |
|---|---|---|
| `PORT` | Port del servidor | 3000 |
| `MONGODB_URI` | URI de MongoDB | mongodb://localhost:27017/t9 |
| `JWT_ACCESS_SECRET` | Secret per access token | - |
| `JWT_REFRESH_SECRET` | Secret per refresh token | - |
| `JWT_ACCESS_EXPIRES` | Durada access token | 15m |
| `JWT_REFRESH_EXPIRES` | Durada refresh token | 7d |
| `EMAIL_HOST` | SMTP host | smtp.ethereal.email |
| `EMAIL_PORT` | SMTP port | 587 |
| `EMAIL_USER` | Email d'enviament | - |
| `EMAIL_PASS` | Password email | - |

---

## 🔑 Endpoints

### 🔐 Autenticació (`/api/auth`)
| Mètode | Ruta | Descripció |
|---|---|---|
| POST | `/register` | Registrar usuari |
| POST | `/login` | Iniciar sessió |
| POST | `/refresh` | Renovar access token |
| POST | `/logout` | Tancar sessió (blacklist) |
| POST | `/forgot-password` | Sol·licitar reset |
| POST | `/reset-password/:token` | Restablir contrasenya |
| GET  | `/me` | Perfil actual |

### 👥 Usuaris (`/api/users`)
| Mètode | Ruta | Descripció |
|---|---|---|
| GET | `/` | Llistar usuaris (admin) |
| GET | `/:id` | Obtenir usuari |
| PUT | `/:id` | Actualitzar usuari |
| DELETE | `/:id` | Eliminar usuari (admin) |
| GET | `/:id/permissions` | Permisos de l'usuari |

### 🎭 Rols (`/api/roles`)
| Mètode | Ruta | Descripció |
|---|---|---|
| GET | `/` | Llistar rols |
| GET | `/:id` | Obtenir rol |
| POST | `/` | Crear rol (admin) |
| PUT | `/:id` | Actualitzar rol (admin) |
| DELETE | `/:id` | Eliminar rol (admin) |
| GET | `/:id/hierarchy` | Jerarquia del rol |
| GET | `/:id/permissions` | Permisos (propis + heretats) |

### 🔑 Permisos (`/api/permissions`)
| Mètode | Ruta | Descripció |
|---|---|---|
| GET | `/` | Llistar permisos |
| GET | `/:id` | Obtenir permís |
| POST | `/` | Crear permís (admin) |
| PUT | `/:id` | Actualitzar permís (admin) |
| DELETE | `/:id` | Eliminar permís (admin) |

### 🤝 Delegacions (`/api/delegations`)
| Mètode | Ruta | Descripció |
|---|---|---|
| GET | `/` | Llistar delegacions |
| GET | `/:id` | Obtenir delegació |
| POST | `/` | Crear delegació |
| PUT | `/:id` | Actualitzar delegació |
| DELETE | `/:id` | Revocar delegació |
| GET | `/user/:userId` | Delegacions d'un usuari |

### 📋 Tasques (`/api/tasks`)
| Mètode | Ruta | Descripció |
|---|---|---|
| GET | `/` | Llistar tasques pròpies |
| GET | `/:id` | Obtenir tasca |
| POST | `/` | Crear tasca |
| PUT | `/:id` | Actualitzar tasca |
| DELETE | `/:id` | Eliminar tasca |

### 📊 Auditoria (`/api/audit`)
| Mètode | Ruta | Descripció |
|---|---|---|
| GET | `/logs` | Logs amb filtres |
| GET | `/logs/:id` | Log per ID |
| GET | `/stats` | Estadístiques |
| GET | `/stats/user/:userId` | Stats per usuari |
| GET | `/export` | Exportar CSV |

---

## 🏛 Jerarquia de rols

```
SUPER_ADMIN (5) → hereta tot d'ADMIN + system:configure, system:backup
ADMIN (4)       → hereta tot de MANAGER + users:manage, roles:manage, audit:view
MANAGER (3)     → hereta tot de USER + tasks:assign, tasks:review, users:view
USER (2)        → hereta tot de VIEWER + tasks:create, tasks:update_own, tasks:delete_own
VIEWER (1)      → tasks:read_own
```

---

## 📊 Rate Limiting

| Rol | Peticions/minut |
|---|---|
| SUPER_ADMIN | 1000 |
| ADMIN | 500 |
| MANAGER | 200 |
| USER | 100 |
| VIEWER | 50 |
