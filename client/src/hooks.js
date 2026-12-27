import { useEffect } from 'react';

export function useTitle(title) {
  useEffect(() => {
    document.title = `${title} | Sharaang Fun Shooting`;
  }, [title]);
}
