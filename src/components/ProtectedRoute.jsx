import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({ children, user, isAdminOnly = false }) => {
    if (!user) {
        // Not logged in
        return <Navigate to="/login" replace />;
    }

    if (isAdminOnly && !user.isAdmin) {
        // Logged in but not an admin
        return <Navigate to="/" replace />;
    }

    return children;
};

export default ProtectedRoute;
