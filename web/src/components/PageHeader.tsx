export function PageHeader({ title }: { title: string }) {
  return (
    <div className="page-header">
      <div className="stripe-bar page-header-stripe" />
      <h1>{title}</h1>
    </div>
  );
}
