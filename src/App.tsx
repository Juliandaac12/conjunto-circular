
import { useEffect, useState } from 'react';
import {
  IonApp, IonPage, IonHeader, IonToolbar, IonTitle, IonContent,
  IonButton, IonButtons, IonCard, IonCardHeader, IonCardTitle,
  IonCardContent, IonInput, IonSelect, IonSelectOption,
  IonSegment, IonSegmentButton, IonLabel, IonTextarea, IonBadge
} from '@ionic/react';
import { sb, subirFoto } from './supabase';

type Perfil = {
  id: string;
  rol: 'pendiente' | 'administrador' | 'equipo';
  conjunto_id: number | null;
};

type Solicitud = {
  id: number;
  material: string;
  fecha: string;
  notas: string;
  estado: string;
  foto_antes: string | null;
  foto_despues: string | null;
  peso: number | null;
  comision: number;
  pago_solicitado: boolean;
  atendida_por: string | null;
  razon_no_atendida: string | null;
  conjuntos: { nombre: string; direccion: string } | null;
};

const valor = (e: any) => String(e.detail.value ?? '');
const aviso = (e: any) => e && alert(e.message);

function Ingreso() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const entrar = async () => {
    const { error } = await sb.auth.signInWithPassword({ email, password });
    aviso(error);
  };

  const registrar = async () => {
    if (!email || !password) return alert('Ingresa tu correo y contraseña.');
    const { error } = await sb.auth.signUp({ email, password });
    alert(error ? error.message : 'Solicitud de acceso enviada. Tu cuenta debe ser aprobada.');
  };

  return (
    <div className="login-layout">
      <div className="login-brand">
        <div className="logo-grande">♻️</div>
        <span className="login-eyebrow">UN FUTURO MÁS SOSTENIBLE</span>
        <h1>Conjunto Circular</h1>
        <p>Transformamos los residuos en nuevas oportunidades. Gestiona tus solicitudes de reciclaje de forma fácil y organizada.</p>
        <div className="login-decoration">🌱 Reducir · Reutilizar · Reciclar</div>
      </div>

      <div className="login-form">
        <span className="section-eyebrow">BIENVENIDO</span>
        <h2>¡Qué bueno tenerte aquí!</h2>
        <p>Ingresa tus datos para continuar.</p>

        <IonInput
          className="campo"
          fill="outline"
          label="Correo electrónico"
          labelPlacement="floating"
          type="email"
          value={email}
          onIonInput={e => setEmail(valor(e))}
        />

        <IonInput
          className="campo"
          fill="outline"
          label="Contraseña"
          labelPlacement="floating"
          type="password"
          value={password}
          onIonInput={e => setPassword(valor(e))}
        />

        <IonButton expand="block" className="boton-principal" onClick={entrar}>
          Ingresar a mi cuenta
        </IonButton>

        <IonButton expand="block" fill="clear" className="boton-secundario" onClick={registrar}>
          Solicitar acceso
        </IonButton>

        <div className="login-footer">♻️ Conjunto Circular · Reciclaje con propósito</div>
      </div>
    </div>
  );
}

function Foto({ ruta }: { ruta: string | null }) {
  const [url, setUrl] = useState('');

  useEffect(() => {
    let activo = true;

    if (ruta) {
      sb.storage.from('fotos').createSignedUrl(ruta, 3600).then(r => {
        if (activo) setUrl(r.data?.signedUrl ?? '');
      });
    } else {
      setUrl('');
    }

    return () => { activo = false; };
  }, [ruta]);

  return url ? (
    <img className="foto" src={url} alt="Evidencia de la recolección" />
  ) : null;
}

function Nueva({ perfil, listo }: { perfil: Perfil; listo: () => void }) {
  const [material, setMaterial] = useState('Cartón y papel');
  const [fecha, setFecha] = useState('');
  const [notas, setNotas] = useState('');
  const [foto, setFoto] = useState<File>();
  const [ocupado, setOcupado] = useState(false);

  const crear = async () => {
    if (!fecha || !foto) return alert('Indica la fecha, hora y una fotografía.');
    if (!perfil.conjunto_id) return alert('Tu usuario no tiene un conjunto asignado.');

    setOcupado(true);

    try {
      const ruta = await subirFoto(foto);

      const { error } = await sb.from('solicitudes').insert({
        conjunto_id: perfil.conjunto_id,
        material,
        notas,
        fecha: new Date(fecha).toISOString(),
        foto_antes: ruta
      });

      if (error) throw error;

      alert('¡Solicitud creada correctamente!');
      listo();
    } catch (e: any) {
      aviso(e);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="formulario-panel">
      <div className="seccion-intro">
        <span className="section-eyebrow">NUEVA SOLICITUD</span>
        <h2>♻️ Registra una recolección</h2>
        <p>Completa los datos del material que deseas entregar.</p>
      </div>

      <IonCard className="panel-card">
        <IonCardContent>
          <label className="campo-label">Tipo de material</label>
          <IonSelect
            className="campo"
            fill="outline"
            value={material}
            onIonChange={e => setMaterial(valor(e))}
          >
            {['Cartón y papel', 'Plástico', 'Vidrio', 'Metal', 'Mixto aprovechable'].map(m =>
              <IonSelectOption key={m} value={m}>{m}</IonSelectOption>
            )}
          </IonSelect>

          <label className="campo-label">Fecha y hora de recolección</label>
          <input
            className="input-nativo"
            type="datetime-local"
            value={fecha}
            onChange={e => setFecha(e.target.value)}
          />

          <label className="campo-label">Fotografía del material</label>
          <input
            className="input-nativo"
            type="file"
            accept="image/*"
            onChange={e => setFoto(e.target.files?.[0])}
          />

          <label className="campo-label">Observaciones</label>
          <IonTextarea
            className="campo"
            fill="outline"
            autoGrow
            placeholder="Describe el material, cantidad aproximada o indicaciones..."
            value={notas}
            onIonInput={e => setNotas(valor(e))}
          />

          <IonButton expand="block" className="boton-principal" disabled={ocupado} onClick={crear}>
            {ocupado ? 'Creando solicitud...' : 'Crear solicitud'}
          </IonButton>
        </IonCardContent>
      </IonCard>
    </div>
  );
}

function Tarjeta({ s, perfil, recargar }: {
  s: Solicitud;
  perfil: Perfil;
  recargar: () => void;
}) {
  const [peso, setPeso] = useState('');
  const [foto, setFoto] = useState<File>();
  const [razon, setRazon] = useState('');
  const [mostrarRazon, setMostrarRazon] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const equipo = perfil.rol === 'equipo';

  const cambiarEstado = async (estado: string, motivo: string | null = null) => {
    setOcupado(true);

    try {
      const { error } = await sb.rpc('cambiar_estado', {
        p_id: s.id,
        p_estado: estado,
        p_razon: motivo
      });

      if (error) throw error;

      alert(estado === 'Rechazada' ? 'Solicitud rechazada y razón guardada.' : 'Solicitud tomada correctamente.');
      setMostrarRazon(false);
      recargar();
    } catch (e: any) {
      aviso(e);
    } finally {
      setOcupado(false);
    }
  };

  const cerrar = async () => {
    if (!(Number(peso) > 0) || !foto) {
      return alert('Indica un peso válido y la fotografía final.');
    }

    setOcupado(true);

    try {
      const ruta = await subirFoto(foto);

      const { error } = await sb.rpc('cerrar_solicitud', {
        p_id: s.id,
        p_peso: Number(peso),
        p_foto: ruta
      });

      if (error) throw error;

      alert('¡Recolección registrada correctamente!');
      recargar();
    } catch (e: any) {
      aviso(e);
    } finally {
      setOcupado(false);
    }
  };

  const colorEstado =
    s.estado === 'Atendida' ? 'success' :
    s.estado === 'Rechazada' ? 'danger' :
    s.estado === 'En gestión' ? 'warning' : 'primary';

  const texto = `Conjunto Circular: solicitud #${s.id} (${s.material}) para ${new Date(s.fecha).toLocaleString('es-CO')}. Estado: ${s.estado}.`;

  return (
    <IonCard className="solicitud-card">
      <div className="solicitud-top">
        <div>
          <span className="solicitud-numero">SOLICITUD #{s.id}</span>
          <h3>{s.material}</h3>
        </div>
        <IonBadge color={colorEstado}>{s.estado}</IonBadge>
      </div>

      <IonCardContent>
        <div className="solicitud-datos">
          <div className="dato">
            <span>📅 Fecha programada</span>
            <strong>{new Date(s.fecha).toLocaleString('es-CO')}</strong>
          </div>
          <div className="dato">
            <span>🏘️ Conjunto</span>
            <strong>{s.conjuntos?.nombre ?? 'No disponible'}</strong>
          </div>
        </div>

        {s.conjuntos?.direccion && <p className="direccion">{s.conjuntos.direccion}</p>}

        {s.notas && (
          <div className="nota-box">
            <strong>Observaciones</strong>
            <p>{s.notas}</p>
          </div>
        )}

        <div className="fotos-grid">
          {s.foto_antes && (
            <div>
              <span className="foto-titulo">Antes de la recolección</span>
              <Foto ruta={s.foto_antes} />
            </div>
          )}
          {s.foto_despues && (
            <div>
              <span className="foto-titulo">Después de la recolección</span>
              <Foto ruta={s.foto_despues} />
            </div>
          )}
        </div>

        {s.estado === 'Rechazada' && s.razon_no_atendida && (
          <div className="razon-box">
            <strong>⚠️ Razón de la no atención</strong>
            <p>{s.razon_no_atendida}</p>
          </div>
        )}

        {s.peso !== null && (
          <div className="comision-box">
            <span>♻️ Material recuperado</span>
            <strong>{s.peso} kg</strong>
            <span>Comisión generada</span>
            <strong>${Number(s.comision).toLocaleString('es-CO')}</strong>
            {s.pago_solicitado && <IonBadge color="success">Pago solicitado</IonBadge>}
          </div>
        )}

        {equipo && s.estado === 'Recibida' && (
          <div className="acciones">
            <IonButton expand="block" className="boton-principal" disabled={ocupado} onClick={() => cambiarEstado('En gestión')}>
              Tomar solicitud
            </IonButton>

            {!mostrarRazon ? (
              <IonButton
                expand="block"
                fill="outline"
                color="danger"
                disabled={ocupado}
                onClick={() => setMostrarRazon(true)}
              >
                Rechazar solicitud
              </IonButton>
            ) : (
              <div className="razon-form">
                <h4>¿Por qué no será atendida?</h4>
                <p>Esta explicación quedará guardada en el historial de la solicitud.</p>
                <IonTextarea
                  className="campo"
                  fill="outline"
                  autoGrow
                  placeholder="Escribe la razón del rechazo..."
                  value={razon}
                  onIonInput={e => setRazon(valor(e))}
                />
                <IonButton
                  expand="block"
                  color="danger"
                  disabled={ocupado || !razon.trim()}
                  onClick={() => cambiarEstado('Rechazada', razon.trim())}
                >
                  Confirmar rechazo
                </IonButton>
                <IonButton expand="block" fill="clear" color="medium" onClick={() => setMostrarRazon(false)}>
                  Cancelar
                </IonButton>
              </div>
            )}
          </div>
        )}

        {equipo && s.estado === 'En gestión' && s.atendida_por === perfil.id && (
          <div className="cierre-form">
            <h4>Finalizar recolección</h4>
            <p>Registra el peso recuperado y adjunta la evidencia final.</p>

            <label className="campo-label">Peso recuperado (kg)</label>
            <IonInput
              className="campo"
              fill="outline"
              type="number"
              min="0.01"
              placeholder="Ej. 15.5"
              value={peso}
              onIonInput={e => setPeso(valor(e))}
            />

            <label className="campo-label">Fotografía después de la recolección</label>
            <input
              className="input-nativo"
              type="file"
              accept="image/*"
              onChange={e => setFoto(e.target.files?.[0])}
            />

            <IonButton expand="block" className="boton-principal" disabled={ocupado} onClick={cerrar}>
              {ocupado ? 'Guardando...' : 'Cerrar recolección'}
            </IonButton>
          </div>
        )}

        <IonButton
          className="whatsapp-button"
          fill="clear"
          expand="block"
          href={`https://wa.me/?text=${encodeURIComponent(texto)}`}
          target="_blank"
        >
          Compartir por WhatsApp
        </IonButton>
      </IonCardContent>
    </IonCard>
  );
}

function MiConjunto({ id }: { id: number }) {
  const [c, setC] = useState({ nombre: '', direccion: '' });

  useEffect(() => {
    sb.from('conjuntos').select('nombre,direccion').eq('id', id).single()
      .then(r => r.data && setC(r.data));
  }, [id]);

  const guardar = async () => {
    const { error } = await sb.from('conjuntos').update(c).eq('id', id);
    alert(error ? error.message : 'Datos guardados correctamente.');
  };

  return (
    <div className="formulario-panel">
      <div className="seccion-intro">
        <span className="section-eyebrow">INFORMACIÓN</span>
        <h2>🏘️ Mi conjunto</h2>
        <p>Consulta y actualiza los datos de tu conjunto residencial.</p>
      </div>
      <IonCard className="panel-card">
        <IonCardContent>
          <label className="campo-label">Nombre del conjunto</label>
          <IonInput className="campo" fill="outline" value={c.nombre}
            onIonInput={e => setC({ ...c, nombre: valor(e) })} />
          <label className="campo-label">Dirección</label>
          <IonInput className="campo" fill="outline" value={c.direccion}
            onIonInput={e => setC({ ...c, direccion: valor(e) })} />
          <IonButton expand="block" className="boton-principal" onClick={guardar}>
            Guardar cambios
          </IonButton>
        </IonCardContent>
      </IonCard>
    </div>
  );
}

function Panel({ perfil }: { perfil: Perfil }) {
  const [vista, setVista] = useState('lista');
  const [filtroAdmin, setFiltroAdmin] = useState('pendientes');
  const [lista, setLista] = useState<Solicitud[]>([]);
  const equipo = perfil.rol === 'equipo';

  const cargar = async () => {
    const { data, error } = await sb.from('solicitudes')
      .select('*, conjuntos(nombre,direccion)')
      .order('id', { ascending: false });

    if (error) {
      aviso(error);
      return;
    }

    setLista((data ?? []) as Solicitud[]);
  };

  useEffect(() => {
    cargar();
    const t = setInterval(cargar, 15000);
    return () => clearInterval(t);
  }, []);

  const recibidas = lista.filter(s => s.estado === 'Recibida').length;
  const gestion = lista.filter(s => s.estado === 'En gestión').length;
  const atendidas = lista.filter(s => s.estado === 'Atendida').length;

  const saldo = lista
    .filter(s => s.atendida_por === perfil.id && !s.pago_solicitado)
    .reduce((a, s) => a + Number(s.comision || 0), 0);

  const pedirPago = async () => {
    const { error } = await sb.rpc('solicitar_pago');
    if (error) return aviso(error);
    alert('Solicitud de pago enviada.');
    cargar();
  };

  const solicitudesAdmin = lista.filter(s =>
    filtroAdmin === 'pendientes'
      ? s.estado === 'Recibida'
      : s.estado === 'En gestión' || s.estado === 'Atendida'
  );

  return (
    <>
      <div className="bienvenida">
        <div>
          <span className="section-eyebrow">TU ESPACIO DE RECICLAJE</span>
          <h1>¡Hola, Julián! 👋</h1>
          <p>{equipo
            ? 'Gracias por hacer posible un mundo más sostenible.'
            : 'Gestiona tus solicitudes y transforma tus residuos en oportunidades.'
          }</p>
        </div>
        <div className="bienvenida-icono">♻️</div>
      </div>

      {equipo && (
        <div className="estadisticas">
          <div className="estadistica">
            <span className="estadistica-icono verde">📥</span>
            <strong>{recibidas}</strong>
            <span>Recibidas</span>
          </div>
          <div className="estadistica">
            <span className="estadistica-icono amarillo">🔄</span>
            <strong>{gestion}</strong>
            <span>En gestión</span>
          </div>
          <div className="estadistica">
            <span className="estadistica-icono azul">✅</span>
            <strong>{atendidas}</strong>
            <span>Atendidas</span>
          </div>
        </div>
      )}

      <div className="navegacion-panel">
        <IonSegment value={vista} onIonChange={e => setVista(valor(e))}>
          <IonSegmentButton value="lista">
            <IonLabel>Solicitudes</IonLabel>
          </IonSegmentButton>
          {equipo
            ? <IonSegmentButton value="comisiones"><IonLabel>Comisiones</IonLabel></IonSegmentButton>
            : <IonSegmentButton value="nueva"><IonLabel>Nueva</IonLabel></IonSegmentButton>}
          {!equipo && <IonSegmentButton value="conjunto"><IonLabel>Mi conjunto</IonLabel></IonSegmentButton>}
        </IonSegment>
      </div>

      {vista === 'lista' && (
        <div className="lista-solicitudes">
          <div className="lista-encabezado">
            <div>
              <span className="section-eyebrow">SEGUIMIENTO</span>
              <h2>{equipo ? 'Solicitudes disponibles' : 'Tus solicitudes'}</h2>
            </div>
            <IonButton fill="clear" size="small" onClick={cargar}>↻ Actualizar</IonButton>
          </div>

          {!equipo && (
            <div className="navegacion-panel">
              <IonSegment
                value={filtroAdmin}
                onIonChange={e => setFiltroAdmin(valor(e))}
              >
                <IonSegmentButton value="pendientes">
                  <IonLabel>Pendientes por revisión</IonLabel>
                </IonSegmentButton>
                <IonSegmentButton value="gestionadas">
                  <IonLabel>Ya gestionadas</IonLabel>
                </IonSegmentButton>
              </IonSegment>
            </div>
          )}

          {(() => {
            const solicitudesVisibles = equipo ? lista : solicitudesAdmin;

            return solicitudesVisibles.length ? (
              solicitudesVisibles.map(s => (
                <Tarjeta key={s.id} s={s} perfil={perfil} recargar={cargar} />
              ))
            ) : (
              <div className="estado-vacio">
                <span>🌱</span>
                <h3>
                  {equipo
                    ? 'Aún no hay solicitudes'
                    : filtroAdmin === 'pendientes'
                      ? 'No hay solicitudes pendientes'
                      : 'Aún no hay solicitudes gestionadas'}
                </h3>
                <p>
                  {equipo
                    ? 'Cuando se registren nuevas solicitudes, aparecerán aquí.'
                    : 'Las solicitudes correspondientes aparecerán aquí cuando cambien de estado.'}
                </p>
              </div>
            );
          })()}
        </div>
      )}

      {vista === 'nueva' && !equipo && (
        <Nueva perfil={perfil} listo={() => { cargar(); setVista('lista'); }} />
      )}

      {vista === 'conjunto' && !equipo && perfil.conjunto_id && (
        <MiConjunto id={perfil.conjunto_id} />
      )}

      {vista === 'comisiones' && equipo && (
        <div className="formulario-panel">
          <div className="seccion-intro">
            <span className="section-eyebrow">TUS RESULTADOS</span>
            <h2>💚 Mis comisiones</h2>
            <p>Consulta el valor generado por las recolecciones que has atendido.</p>
          </div>
          <div className="saldo-card">
            <span>Saldo disponible</span>
            <strong>${saldo.toLocaleString('es-CO')}</strong>
            <p>Comisiones de solicitudes atendidas pendientes de pago.</p>
            <IonButton expand="block" disabled={!saldo} onClick={pedirPago}>
              Solicitar pago
            </IonButton>
          </div>
        </div>
      )}

      <div className="pie-panel">♻️ Cada acción cuenta. Gracias por reciclar con propósito.</div>
    </>
  );
}

export default function App() {
  const [uid, setUid] = useState<string>();
  const [perfil, setPerfil] = useState<Perfil>();

  useEffect(() => {
    const { data } = sb.auth.onAuthStateChange((_e, s) => setUid(s?.user.id));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    setPerfil(undefined);

    if (uid) {
      sb.from('perfiles').select('*').eq('id', uid).single()
        .then(r => {
          aviso(r.error);
          setPerfil(r.data ?? undefined);
        });
    }
  }, [uid]);

  return (
    <IonApp>
      <IonPage>
        <IonHeader>
          <IonToolbar color="primary">
            <IonTitle>
              <span className="marca-toolbar">♻️ Conjunto Circular</span>
            </IonTitle>
            {uid && (
              <IonButtons slot="end">
                <IonButton onClick={() => sb.auth.signOut()}>Salir</IonButton>
              </IonButtons>
            )}
          </IonToolbar>
        </IonHeader>

        <IonContent className="ion-padding">
          <div className="caja">
            {!uid ? <Ingreso /> :
              !perfil ? <div className="cargando">Cargando tu espacio... 🌿</div> :
              perfil.rol === 'pendiente'
                ? <div className="estado-vacio">
                    <span>⏳</span>
                    <h2>Tu cuenta está pendiente</h2>
                    <p>Un administrador debe aprobar tu acceso antes de que puedas utilizar la plataforma.</p>
                    <IonButton fill="outline" onClick={() => sb.auth.signOut()}>Cerrar sesión</IonButton>
                  </div>
                : <Panel key={perfil.id} perfil={perfil} />
            }
          </div>
        </IonContent>
      </IonPage>
    </IonApp>
  );
}
