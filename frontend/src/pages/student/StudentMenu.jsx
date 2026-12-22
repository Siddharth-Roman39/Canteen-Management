import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { UtensilsCrossed, ShoppingCart } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Button from '../../components/common/Button'
import SearchBar from '../../components/common/SearchBar'
import Select from '../../components/common/Select'
import SkeletonLoader from '../../components/common/SkeletonLoader'
import EmptyState from '../../components/common/EmptyState'
import ErrorState from '../../components/common/ErrorState'
import MenuCard from '../../components/menu/MenuCard'
import { getMenuItems, MENU_CATEGORIES } from '../../services/menuService'
import { useCart } from '../../context/CartContext'
import { useSocket } from '../../context/SocketContext'

function StudentMenu() {
  const navigate = useNavigate()
  const { items: cartItems, totalQuantity, addItem, increaseQuantity, decreaseQuantity } = useCart()
  const { socket, reconnectTick } = useSocket()
  const [searchParams, setSearchParams] = useSearchParams()
  const initialCategory = searchParams.get('category') || 'all'

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState(
    MENU_CATEGORIES.includes(initialCategory) ? initialCategory : 'all'
  )
  const [availability, setAvailability] = useState('all')
  const [sort, setSort] = useState('newest')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    const timer = setTimeout(async () => {
      try {
        const response = await getMenuItems({
          search: search.trim() || undefined,
          category,
          availability,
          sort,
          limit: 100
        })
        if (active) {
          setItems(response.data?.items || [])
          setError('')
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to fetch menu items')
        }
      } finally {
        if (active) setLoading(false)
      }
    }, 200)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [search, category, availability, sort, reloadKey, reconnectTick])

  // Real-time menu & availability synchronization
  useEffect(() => {
    if (!socket) return

    const handleAvailabilityUpdate = (updatedItem) => {
      setItems((prev) =>
        prev.map((item) =>
          item._id === updatedItem._id ? updatedItem : item
        )
      )
    }

    const handleMenuUpdate = () => {
      setReloadKey((k) => k + 1)
    }

    socket.on('menu:availability-updated', handleAvailabilityUpdate)
    socket.on('menu:updated', handleMenuUpdate)

    return () => {
      socket.off('menu:availability-updated', handleAvailabilityUpdate)
      socket.off('menu:updated', handleMenuUpdate)
    }
  }, [socket])

  // Refresh availability when tab regains focus
  useEffect(() => {
    const handleFocus = () => {
      setReloadKey((k) => k + 1)
    }
    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [])

  const fetchMenu = () => {
    setLoading(true)
    setError('')
    setReloadKey((k) => k + 1)
  }

  const handleCategoryChange = (value) => {
    setCategory(value)
    if (value === 'all') {
      searchParams.delete('category')
      setSearchParams(searchParams, { replace: true })
    } else {
      setSearchParams({ category: value }, { replace: true })
    }
  }

  const getCartQuantity = (menuItemId) => {
    const found = cartItems.find((c) => c.menuItemId === String(menuItemId))
    return found ? found.quantity : 0
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Canteen Menu"
        description="Browse freshly prepared snacks, meals, beverages, and desserts."
        actions={
          totalQuantity > 0 ? (
            <Button onClick={() => navigate('/student/cart')}>
              <ShoppingCart className="w-4 h-4" />
              View Cart ({totalQuantity})
            </Button>
          ) : null
        }
      />

      {/* Search & Filters */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search by food name or description..."
            className="md:col-span-2"
          />

          <Select
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            options={[
              { value: 'all', label: 'All Availability' },
              { value: 'available', label: 'Available Only' },
              { value: 'unavailable', label: 'Unavailable Only' }
            ]}
          />

          <Select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            options={[
              { value: 'newest', label: 'Sort: Recently Added' },
              { value: 'price_asc', label: 'Price: Low to High' },
              { value: 'price_desc', label: 'Price: High to Low' },
              { value: 'name_asc', label: 'Name: A to Z' }
            ]}
          />
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {['all', ...MENU_CATEGORIES].map((cat) => {
            const active = category === cat
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition ${
                  active
                    ? 'bg-[#D32F2F] text-white border-[#D32F2F]'
                    : 'bg-white text-[#64748B] border-[#E5E7EB] hover:bg-[#F8FAFC] hover:text-[#1F2937]'
                }`}
              >
                {cat === 'all' ? 'All Categories' : cat}
              </button>
            )
          })}
        </div>
      </div>

      {/* Menu Grid */}
      {loading ? (
        <SkeletonLoader variant="cards" count={8} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchMenu} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="No dishes found"
          description="Try adjusting your search or category filter."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {items.map((item) => (
            <MenuCard
              key={item._id}
              item={item}
              cartQuantity={getCartQuantity(item._id)}
              onAddToCart={(it) => addItem(it, 1)}
              onIncrease={increaseQuantity}
              onDecrease={decreaseQuantity}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default StudentMenu
