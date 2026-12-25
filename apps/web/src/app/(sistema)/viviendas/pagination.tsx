interface PaginationProps {
  page: number;
  pages: number;
  goTo: (page: number) => void;
}

export function Pagination({ page, pages, goTo }: PaginationProps) {
  const near = page < 3 ? [1, 2, 3] : [1, page - 1, page, page + 1];
  const numbers = [...new Set([...near, pages])].filter((number) => number <= pages);
  const button = "min-h-11 min-w-5 cursor-pointer disabled:cursor-default disabled:opacity-50 lg:min-h-0";

  return (
    <nav aria-label="Páginas" className="flex flex-wrap items-center gap-x-2 text-xs lg:gap-x-3 font-medium text-titulo">
      <button disabled={page === 1} onClick={() => goTo(page - 1)} className={button}>
        ← Anterior
      </button>
      {numbers.map((number, index) => (
        <span key={number} className="flex items-center gap-x-2 lg:gap-x-3">
          {index > 0 && number > numbers[index - 1] + 1 && <span>...</span>}
          <button
            aria-current={number === page ? "page" : undefined}
            aria-label={`Página ${number}`}
            onClick={() => goTo(number)}
            className={`${button} aria-[current=page]:font-bold aria-[current=page]:underline`}
          >
            {number}
          </button>
        </span>
      ))}
      <button disabled={page === pages} onClick={() => goTo(page + 1)} className={button}>
        Siguiente →
      </button>
    </nav>
  );
}
