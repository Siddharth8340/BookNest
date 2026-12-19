import { useEffect, useState } from 'react';
import api from '../services/api';
import CategoryCard from '../components/CategoryCard';
import LoadingSpinner from '../components/LoadingSpinner';
import './CategoriesPage.css';

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/categories/')
      .then((res) => setCategories(res.data))
      .catch((err) => console.error('Error loading categories:', err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner message="Loading book categories..." />;

  return (
    <div className="container py-5 fade-in-up bn-categories-page">
      <div className="mb-4">
        <h1 className="mb-1">Browse by Category</h1>
        <p className="text-muted mb-0">
          Pick a genre to explore curated titles in our collection
        </p>
      </div>

      <div className="row g-4">
        {categories.map((category) => (
          <div className="col-md-6 col-lg-4" key={category.id}>
            <CategoryCard category={category} />
          </div>
        ))}
      </div>
    </div>
  );
}
