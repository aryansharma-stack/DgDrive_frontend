import { useEffect, useState } from 'react';
import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router-dom';
import { store } from './redux/store';
import { router } from './routes/router';
import { useAppDispatch, useAppSelector } from './redux/hooks';
import { checkAuth, fetchRolesPermissions } from './redux/slices/authSlice';
import { getCookie } from './utils/cookieManager';

function AppContent() {
  const dispatch = useAppDispatch();
  const { loading } = useAppSelector((state) => state.auth);
  const [authCheckComplete, setAuthCheckComplete] = useState(false);

  useEffect(() => {
    const token = getCookie('access_token');
    if (!token) {
      setAuthCheckComplete(true);
      return;
    }

    dispatch(checkAuth())
      .unwrap()
      .then((user) => {
        if (user) {
          dispatch(fetchRolesPermissions());
        }
      })
      .catch(() => {
        // ignore errors here; protected routes will redirect if unauthenticated
      })
      .finally(() => {
        setAuthCheckComplete(true);
      });
  }, [dispatch]);

  // Show loading spinner during initial auth check
  if (loading || !authCheckComplete) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
          <p className="mt-4 text-gray-700">Loading...</p>
        </div>
      </div>
    );
  }

  return <RouterProvider router={router} />;
}

function App() {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
}

export default App;
