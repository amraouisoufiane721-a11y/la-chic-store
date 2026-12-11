import { useCatalog } from '../../context/CatalogContext';

/** Affiche le chargement du catalogue ou une erreur de connexion à la base. */
export function CatalogStatus() {
  const { isSeeding, catalogError } = useCatalog();
  if (catalogError) {
    return (
      <p role="alert" className="border border-error/30 bg-error/10 px-4 py-4 text-sm font-semibold text-error">
        Le catalogue est momentanément indisponible. Veuillez réessayer dans quelques instants.
      </p>
    );
  }
  if (isSeeding) {
    return (
      <p role="status" className="py-10 text-center text-sm text-ink-muted">
        Chargement du catalogue…
      </p>
    );
  }
  return null;
}
