import { getSession } from '@auth0/nextjs-auth0'

export default async function Home() {
  const session = await getSession()

  return (
    <div className="container mx-auto px-4 py-8">
      <header className="flex justify-between items-center mb-12">
        <h1 className="text-3xl font-bold">ProSets</h1>
        <nav>
          {session ? (
            <div className="flex items-center space-x-4">
              <span>Welcome, {session.user.name}</span>
              <a href="/api/auth/logout" className="btn btn-secondary">
                Logout
              </a>
            </div>
          ) : (
            <a href="/api/auth/login" className="btn btn-primary">
              Login
            </a>
          )}
        </nav>
      </header>

      <main>
        <section className="text-center mb-16">
          <h2 className="text-5xl font-bold mb-4">
            Discover & Sell Digital Assets
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            The marketplace for creators and buyers of digital assets
          </p>
          <div className="flex justify-center space-x-4">
            <a href="/marketplace" className="btn btn-primary">
              Browse Assets
            </a>
            {session && (
              <a href="/dashboard" className="btn btn-secondary">
                Dashboard
              </a>
            )}
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-xl font-semibold mb-2">Graphics</h3>
            <p className="text-gray-600">
              Vector graphics, illustrations, and design elements
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-xl font-semibold mb-2">Templates</h3>
            <p className="text-gray-600">
              Website templates, UI kits, and design systems
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-xl font-semibold mb-2">Fonts</h3>
            <p className="text-gray-600">
              Premium fonts for all your design needs
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}