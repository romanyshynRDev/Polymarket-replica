import Link from "next/link";

export function CategoryNav() {
  return (
    <div className="max-w-[1350px] w-full flex px-4 lg:px-6 mx-auto min-w-0 overflow-x-auto">
      <div className="relative w-full">
        <div className="absolute left-0 w-8 md:w-16 bg-gradient-to-r from-background to-transparent z-[2] pointer-events-none transition-opacity duration-200 opacity-0 top-1 bottom-1" />
        <div className="flex overflow-x-auto snap-x scroll-px-3 snap-mandatory min-w-0 no-scrollbar h-12 pl-0 items-center w-full">
          <Link
            className="inline-flex cursor-pointer h-full items-center justify-center whitespace-nowrap rounded-md px-2.5 py-1 ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-text text-body-base gap-1.5 font-semibold tracking-[-0.005em] text-text"
            href="/"
            aria-current="page"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18">
              <path
                d="M1.75,12.25l3.646-3.646c.195-.195,.512-.195,.707,0l3.293,3.293c.195,.195,.512,.195,.707,0l6.146-6.146"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                data-color="color-2"
              />
              <polyline
                points="11.25 5.75 16.25 5.75 16.25 10.75"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
              />
            </svg>
            <span>Trending</span>
          </Link>

          <Link className="inline-flex cursor-pointer h-full items-center justify-center whitespace-nowrap rounded-md px-2.5 py-1 font-semibold ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-text text-body-base gap-1.5 text-text-secondary" href="/breaking">
            Breaking
          </Link>
          <Link className="inline-flex cursor-pointer h-full items-center justify-center whitespace-nowrap rounded-md px-2.5 py-1 font-semibold ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-text text-body-base gap-1.5 text-text-secondary" href="/new">
            New
          </Link>

          <div className="hidden lg:flex h-3.5 w-0.5 rounded-full bg-neutral-100 mx-2 shrink-0" />

          <Link className="inline-flex cursor-pointer h-full items-center justify-center whitespace-nowrap rounded-md py-1 font-semibold ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-text text-body-base gap-1.5 text-text-secondary px-2.5" href="/politics">
            Politics
          </Link>
          <Link className="inline-flex cursor-pointer h-full items-center justify-center whitespace-nowrap rounded-md py-1 font-semibold ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-text text-body-base gap-1.5 text-text-secondary px-2.5" href="/sports/live">
            Sports
          </Link>
          <Link className="inline-flex cursor-pointer h-full items-center justify-center whitespace-nowrap rounded-md py-1 font-semibold ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-text text-body-base gap-1.5 text-text-secondary px-2.5" href="/crypto">
            Crypto
          </Link>
          <Link className="inline-flex cursor-pointer h-full items-center justify-center whitespace-nowrap rounded-md py-1 font-semibold ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-text text-body-base gap-1.5 text-text-secondary px-2.5" href="/esports/live">
            Esports
          </Link>
          <Link className="inline-flex cursor-pointer h-full items-center justify-center whitespace-nowrap rounded-md py-1 font-semibold ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-text text-body-base gap-1.5 text-text-secondary px-2.5" href="/iran">
            Iran
          </Link>
          <Link className="inline-flex cursor-pointer h-full items-center justify-center whitespace-nowrap rounded-md py-1 font-semibold ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-text text-body-base gap-1.5 text-text-secondary px-2.5" href="/finance">
            Finance
          </Link>
          <Link className="inline-flex cursor-pointer h-full items-center justify-center whitespace-nowrap rounded-md py-1 font-semibold ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-text text-body-base gap-1.5 text-text-secondary px-2.5" href="/geopolitics">
            Geopolitics
          </Link>
          <Link className="inline-flex cursor-pointer h-full items-center justify-center whitespace-nowrap rounded-md py-1 font-semibold ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-text text-body-base gap-1.5 text-text-secondary px-2.5" href="/tech">
            Tech
          </Link>
          <Link className="inline-flex cursor-pointer h-full items-center justify-center whitespace-nowrap rounded-md py-1 font-semibold ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-text text-body-base gap-1.5 text-text-secondary px-2.5" href="/pop-culture">
            Culture
          </Link>
          <Link className="inline-flex cursor-pointer h-full items-center justify-center whitespace-nowrap rounded-md py-1 font-semibold ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-text text-body-base gap-1.5 text-text-secondary px-2.5" href="/economy">
            Economy
          </Link>
          <Link className="inline-flex cursor-pointer h-full items-center justify-center whitespace-nowrap rounded-md py-1 font-semibold ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-text text-body-base gap-1.5 text-text-secondary px-2.5" href="/weather">
            Weather
          </Link>
          <Link className="inline-flex cursor-pointer h-full items-center justify-center whitespace-nowrap rounded-md py-1 font-semibold ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-text text-body-base gap-1.5 text-text-secondary px-2.5" href="/mentions">
            Mentions
          </Link>
          <Link className="inline-flex cursor-pointer h-full items-center justify-center whitespace-nowrap rounded-md py-1 font-semibold ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-text text-body-base gap-1.5 text-text-secondary px-2.5" href="/elections">
            Elections
          </Link>

          <button
            type="button"
            id="radix-_r_j_"
            aria-haspopup="menu"
            aria-expanded="false"
            data-state="closed"
            data-slot="dropdown-menu-trigger"
            aria-label="Open more navigation links"
            className="group hover:text-text my-auto hidden lg:flex gap-1.5 font-medium rounded-md text-body-base text-text-secondary cursor-pointer py-1 px-3 h-10 items-center outline-none"
          >
            More
            <svg xmlns="http://www.w3.org/2000/svg" width="12px" height="12px" viewBox="0 0 12 12" className="transition-transform duration-200">
              <polyline points="1.75 4.25 6 8.5 10.25 4.25" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
            </svg>
          </button>
        </div>
        <div className="absolute right-0 w-8 md:w-16 bg-gradient-to-l from-background to-transparent z-[2] pointer-events-none transition-opacity duration-200 opacity-0 top-1 bottom-1" />
      </div>
    </div>
  );
}

