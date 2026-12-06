import { Link } from "react-router-dom";

const NotFound = () => {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 text-white">
            <h1 className="text-7xl font-bold text-blue-500">404</h1>

            <h2 className="mt-4 text-2xl font-semibold">
                Page Not Found
            </h2>

            <p className="mt-2 text-slate-400">
                The page you are looking for does not exist.
            </p>

            <Link
                to="/"
                className="mt-6 rounded-lg bg-blue-600 px-5 py-3 font-medium hover:bg-blue-500"
            >
                Back to Dashboard
            </Link>
        </div>
    );
};

export default NotFound;