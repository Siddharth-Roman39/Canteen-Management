import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { useAuth } from './AuthContext'

export const MAX_ITEM_QUANTITY = 20

const CartContext = createContext(null)

const getStorageKey = (userId) => `canteen_cart_${userId}`

const readStoredCart = (userId) => {
  if (!userId) return []
  try {
    const raw = localStorage.getItem(getStorageKey(userId))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const { user } = useAuth()
  const studentId =
    user?.role === 'student' ? String(user.id || user._id || '') : ''

  const [items, setItems] = useState(() => readStoredCart(studentId))
  const [prevStudentId, setPrevStudentId] = useState(studentId)

  if (studentId !== prevStudentId) {
    setPrevStudentId(studentId)
    setItems(readStoredCart(studentId))
  }

  useEffect(() => {
    if (!studentId) return
    try {
      localStorage.setItem(getStorageKey(studentId), JSON.stringify(items))
    } catch {
      // Ignore storage quota errors
    }
  }, [items, studentId])

  const addItem = (menuItem, quantity = 1) => {
    if (!menuItem || !menuItem.isAvailable) {
      toast.error('Item is currently unavailable')
      return
    }

    const menuItemId = String(menuItem._id)
    const existing = items.find((i) => i.menuItemId === menuItemId)

    if (existing) {
      const nextQty = Math.min(MAX_ITEM_QUANTITY, existing.quantity + quantity)
      if (nextQty === existing.quantity) {
        toast.error(`Maximum ${MAX_ITEM_QUANTITY} units allowed per item`)
        return
      }

      setItems((prev) =>
        prev.map((i) =>
          i.menuItemId === menuItemId
            ? {
                ...i,
                name: menuItem.name,
                unitPrice: Number(menuItem.price),
                category: menuItem.category,
                imageUrl: menuItem.imageUrl,
                quantity: Math.min(MAX_ITEM_QUANTITY, i.quantity + quantity)
              }
            : i
        )
      )
      toast.success('Cart updated')
      return
    }

    setItems((prev) => [
      ...prev,
      {
        menuItemId,
        name: menuItem.name,
        unitPrice: Number(menuItem.price),
        category: menuItem.category,
        imageUrl: menuItem.imageUrl || '',
        quantity: Math.min(MAX_ITEM_QUANTITY, Math.max(1, quantity))
      }
    ])
    toast.success('Item added to cart')
  }

  const removeItem = (menuItemId) => {
    setItems((prev) => prev.filter((i) => i.menuItemId !== String(menuItemId)))
    toast.success('Item removed from cart')
  }

  const updateQuantity = (menuItemId, nextQuantity) => {
    const id = String(menuItemId)
    if (nextQuantity <= 0) {
      removeItem(id)
      return
    }
    const clamped = Math.min(MAX_ITEM_QUANTITY, nextQuantity)
    if (nextQuantity > MAX_ITEM_QUANTITY) {
      toast.error(`Maximum ${MAX_ITEM_QUANTITY} units allowed per item`)
    }
    setItems((prev) =>
      prev.map((i) => (i.menuItemId === id ? { ...i, quantity: clamped } : i))
    )
  }

  const increaseQuantity = (menuItemId) => {
    const existing = items.find((i) => i.menuItemId === String(menuItemId))
    if (!existing) return
    updateQuantity(menuItemId, existing.quantity + 1)
  }

  const decreaseQuantity = (menuItemId) => {
    const existing = items.find((i) => i.menuItemId === String(menuItemId))
    if (!existing) return
    updateQuantity(menuItemId, existing.quantity - 1)
  }

  const syncPricesFromServer = (validatedItems = []) => {
    const priceMap = new Map(
      validatedItems.map((v) => [String(v.menuItemId), v])
    )
    setItems((prev) =>
      prev.map((item) => {
        const serverItem = priceMap.get(item.menuItemId)
        if (!serverItem) return item
        return {
          ...item,
          name: serverItem.name,
          unitPrice: Number(serverItem.unitPrice),
          imageUrl: serverItem.imageUrl || item.imageUrl
        }
      })
    )
  }

  const clearCart = () => {
    setItems([])
    if (studentId) {
      localStorage.removeItem(getStorageKey(studentId))
    }
  }

  const totalQuantity = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  )

  const subtotal = useMemo(() => {
    const paise = items.reduce(
      (sum, item) => sum + Math.round(item.unitPrice * 100) * item.quantity,
      0
    )
    return Number((paise / 100).toFixed(2))
  }, [items])

  const value = {
    items,
    totalQuantity,
    subtotal,
    finalAmount: subtotal,
    addItem,
    removeItem,
    updateQuantity,
    increaseQuantity,
    decreaseQuantity,
    syncPricesFromServer,
    clearCart
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => useContext(CartContext)
