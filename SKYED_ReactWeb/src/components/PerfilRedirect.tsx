import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { rutaPerfil } from '../utils/siteContext';

/** Compatibilidad: la antigua ruta /perfil ahora lleva al último perfil visitado (o al login). */
export default function PerfilRedirect() {
  const { user, verificando } = useAuth();
  if (verificando) return null;
  if (!user) return <Navigate to="/login" replace />;
  const esAdmin = user.roles.some((rol) => rol === 'adminDeportivo' || rol === 'adminSocial');
  return <Navigate to={rutaPerfil(esAdmin)} replace />;
}
