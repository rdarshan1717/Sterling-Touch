import { useState } from 'react';

const JewelryImage = ({ src, alt, className = "", objectFit = "cover" }) => {
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  if (!src || error) {
    return (
      <div className={`mia-placeholder-img ${className}`}>
        {/* The icon and text are handled by CSS pseudo-elements */}
      </div>
    );
  }

  return (
    <div className={`jewelry-image-wrapper ${className}`} style={{ position: 'relative', width: '100%', height: '100%' }}>
      {loading && <div className="image-loading-shimmer"></div>}
      <img
        src={src}
        alt={alt}
        className={className}
        onLoad={() => setLoading(false)}
        onError={() => setError(true)}
        style={{ 
          width: '100%', 
          height: '100%', 
          objectFit: objectFit,
          display: loading ? 'none' : 'block' 
        }}
      />
    </div>
  );
};

export default JewelryImage;
