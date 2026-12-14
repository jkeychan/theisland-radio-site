export function PageHeader({ title }: { title: string }) {
  return (
    <div className="page-header">
      <div className="page-header-stripe" />
      <h1>{title}</h1>
    </div>
  );
}
