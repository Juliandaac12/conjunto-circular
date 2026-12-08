import { useEffect, useState } from 'react';
import { IonApp, IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonButtons, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonInput, IonSelect, IonSelectOption, IonSegment, IonSegmentButton, IonLabel } from '@ionic/react';
import { sb, subirFoto } from './supabase';

type Perfil = { id: string; rol: 'pendiente' | 'administrador' | 'equipo'; conjunto_id: number | null };
type Solicitud = { id: number; material: string; fecha: string; notas: string; estado: string; foto_antes: string | null; foto_despues: string | null; peso: number | null; comision: number; pago_solicitado: boolean; atendida_por: string | null; conjuntos: { nombre: string; direccion: string } | null };

const valor = (e: any) => String(e.detail.value ?? '');
const aviso = (e: any) => e && alert(e.message);

function Ingreso() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const entrar = async () => aviso((await sb.auth.signInWithPassword({ email, password })).error);
  const registrar = async () => {
    const { error } = await sb.auth.signUp({ email, password });
    alert(error ? error.message : 'Solicitud de acceso enviada. Falta que se apruebe tu cuenta.');
  };
  return (<>
    <h2>Reciclaje coordinado y con evidencia</h2>
    <IonInput fill="outline" label="Correo" labelPlacement="floating" type="email" onIonInput={e => setEmail(valor(e))} />
    <IonInput className="ion-margin-top" fill="outline" label="Contraseña" labelPlacement="floating" type="password" onIonInput={e => setPassword(valor(e))} />
    <IonButton expand="block" className="ion-margin-top" onClick={entrar}>Ingresar</IonButton>
    <IonButton expand="block" fill="clear" onClick={registrar}>Solicitar acceso</IonButton>
  </>);
}

function Foto({ ruta }: { ruta: string | null }) {
  const [url, setUrl] = useState('');
  useEffect(() => { if (ruta) sb.storage.from('fotos').createSignedUrl(ruta, 3600).then(r => setUrl(r.data?.signedUrl ?? '')); }, [ruta]);
  return url ? <img className="foto" src={url} alt="Evidencia de la recolección" /> : null;
}

function Nueva({ perfil, listo }: { perfil: Perfil; listo: () => void }) {
  const [material, setMaterial] = useState('Cartón y papel');
  const [fecha, setFecha] = useState('');
  const [notas, setNotas] = useState('');
  const [foto, setFoto] = useState<File>();
  const [ocupado, setOcupado] = useState(false);
  const crear = async () => {
    if (!fecha || !foto) return alert('Indica fecha, hora y una foto.');
    setOcupado(true);
    try {
      const { error } = await sb.from('solicitudes').insert({ conjunto_id: perfil.conjunto_id, material, notas, fecha: new Date(fecha).toISOString(), foto_antes: await subirFoto(foto) });
      if (error) throw error;
      listo();
    } catch (e) { aviso(e); }
    setOcupado(false);
  };
  return (<>
    <IonSelect label="Material" value={material} onIonChange={e => setMaterial(valor(e))}>
      {['Cartón y papel', 'Plástico', 'Vidrio', 'Metal', 'Mixto aprovechable'].map(m => <IonSelectOption key={m} value={m}>{m}</IonSelectOption>)}
    </IonSelect>
    <p>Fecha y hora<br /><input type="datetime-local" onChange={e => setFecha(e.target.value)} /></p>
    <p>Foto del material<br /><input type="file" accept="image/*" onChange={e => setFoto(e.target.files?.[0])} /></p>
    <IonInput label="Observaciones" labelPlacement="stacked" onIonInput={e => setNotas(valor(e))} />
    <IonButton expand="block" disabled={ocupado} onClick={crear}>Crear solicitud</IonButton>
  </>);
}

function Tarjeta({ s, perfil, recargar }: { s: Solicitud; perfil: Perfil; recargar: () => void }) {
  const [peso, setPeso] = useState('');
  const [foto, setFoto] = useState<File>();
  const [ocupado, setOcupado] = useState(false);
  const equipo = perfil.rol === 'equipo';
  const rpc = async (fn: string, args: object) => { aviso((await sb.rpc(fn, args)).error); recargar(); };
  const cerrar = async () => {
    if (!(Number(peso) > 0) || !foto) return alert('Indica el peso y la foto final.');
    setOcupado(true);
    try { await rpc('cerrar_solicitud', { p_id: s.id, p_peso: Number(peso), p_foto: await subirFoto(foto) }); } catch (e) { aviso(e); }
    setOcupado(false);
  };
  const texto = `Conjunto Circular: solicitud #${s.id} (${s.material}) para ${new Date(s.fecha).toLocaleString('es-CO')}. Estado: ${s.estado}.`;
  return (
    <IonCard>
      <IonCardHeader><IonCardTitle>#{s.id} {s.material}</IonCardTitle></IonCardHeader>
      <IonCardContent>
        <p><b>{s.estado}</b>, {new Date(s.fecha).toLocaleString('es-CO')}</p>
        <p>{s.conjuntos?.nombre}, {s.conjuntos?.direccion}</p>
        <p>{s.notas}</p>
        <Foto ruta={s.foto_antes} /><Foto ruta={s.foto_despues} />
        {s.peso && <p>Peso: {s.peso} kg. Comisión: ${s.comision.toLocaleString('es-CO')} {s.pago_solicitado && '(pago solicitado)'}</p>}
        {equipo && s.estado === 'Recibida' && <>
          <IonButton onClick={() => rpc('cambiar_estado', { p_id: s.id, p_estado: 'En gestión' })}>Tomar caso</IonButton>
          <IonButton fill="outline" color="danger" onClick={() => rpc('cambiar_estado', { p_id: s.id, p_estado: 'Rechazada' })}>Rechazar</IonButton>
        </>}
        {equipo && s.estado === 'En gestión' && <>
          <IonInput label="Peso (kg)" type="number" onIonInput={e => setPeso(valor(e))} />
          <input type="file" accept="image/*" onChange={e => setFoto(e.target.files?.[0])} />
          <IonButton expand="block" disabled={ocupado} onClick={cerrar}>Cerrar recolección</IonButton>
        </>}
        <IonButton fill="clear" href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank">Avisar por WhatsApp</IonButton>
      </IonCardContent>
    </IonCard>
  );
}

function MiConjunto({ id }: { id: number }) {
  const [c, setC] = useState({ nombre: '', direccion: '' });
  useEffect(() => { sb.from('conjuntos').select('nombre,direccion').eq('id', id).single().then(r => r.data && setC(r.data)); }, [id]);
  const guardar = async () => { const { error } = await sb.from('conjuntos').update(c).eq('id', id); alert(error ? error.message : 'Datos guardados'); };
  return (<>
    <IonInput label="Nombre" labelPlacement="stacked" value={c.nombre} onIonInput={e => setC({ ...c, nombre: valor(e) })} />
    <IonInput label="Dirección" labelPlacement="stacked" value={c.direccion} onIonInput={e => setC({ ...c, direccion: valor(e) })} />
    <IonButton expand="block" onClick={guardar}>Guardar datos</IonButton>
  </>);
}

function Panel({ perfil }: { perfil: Perfil }) {
  const [vista, setVista] = useState('lista');
  const [lista, setLista] = useState<Solicitud[]>([]);
  const equipo = perfil.rol === 'equipo';
  const cargar = async () => {
    const { data, error } = await sb.from('solicitudes').select('*, conjuntos(nombre,direccion)').order('id', { ascending: false });
    aviso(error);
    setLista((data ?? []) as Solicitud[]);
  };
  useEffect(() => { cargar(); const t = setInterval(cargar, 15000); return () => clearInterval(t); }, []);
  const saldo = lista.filter(s => s.atendida_por === perfil.id && !s.pago_solicitado).reduce((a, s) => a + s.comision, 0);
  const pedirPago = async () => { aviso((await sb.rpc('solicitar_pago')).error); cargar(); };
  return (<>
    <IonSegment value={vista} onIonChange={e => setVista(valor(e))}>
      <IonSegmentButton value="lista"><IonLabel>Solicitudes</IonLabel></IonSegmentButton>
      {equipo
        ? <IonSegmentButton value="comisiones"><IonLabel>Comisiones</IonLabel></IonSegmentButton>
        : <IonSegmentButton value="nueva"><IonLabel>Nueva</IonLabel></IonSegmentButton>}
      {!equipo && <IonSegmentButton value="conjunto"><IonLabel>Mi conjunto</IonLabel></IonSegmentButton>}
    </IonSegment>
    {vista === 'lista' && (lista.length ? lista.map(s => <Tarjeta key={s.id} s={s} perfil={perfil} recargar={cargar} />) : <p>Aún no hay solicitudes.</p>)}
    {vista === 'nueva' && <Nueva perfil={perfil} listo={() => { cargar(); setVista('lista'); }} />}
    {vista === 'conjunto' && <MiConjunto id={perfil.conjunto_id!} />}
    {vista === 'comisiones' && <>
      <h2>Saldo disponible: ${saldo.toLocaleString('es-CO')}</h2>
      <IonButton expand="block" disabled={!saldo} onClick={pedirPago}>Solicitar pago</IonButton>
    </>}
  </>);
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
    if (uid) sb.from('perfiles').select('*').eq('id', uid).single().then(r => { aviso(r.error); setPerfil(r.data ?? undefined); });
  }, [uid]);
  return (
    <IonApp><IonPage>
      <IonHeader><IonToolbar color="primary">
        <IonTitle>Conjunto Circular</IonTitle>
        {uid && <IonButtons slot="end"><IonButton onClick={() => sb.auth.signOut()}>Salir</IonButton></IonButtons>}
      </IonToolbar></IonHeader>
      <IonContent className="ion-padding"><div className="caja">
        {!uid ? <Ingreso /> : !perfil ? <p>Cargando…</p> : perfil.rol === 'pendiente' ? <p>Tu cuenta está pendiente de aprobación.</p> : <Panel key={perfil.id} perfil={perfil} />}
      </div></IonContent>
    </IonPage></IonApp>
  );
}
