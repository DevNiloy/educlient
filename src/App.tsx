import { RouterProvider, createBrowserRouter } from 'react-router-dom';
import { routes } from './router';
import { AuthProvider } from './context/AuthContext';
import { RoleProvider } from './context/RoleContext';

const router = createBrowserRouter(routes);

export default function App() {
  return (
    <AuthProvider>
      <RoleProvider>
        <RouterProvider router={router} />
      </RoleProvider>
    </AuthProvider>
  );
}