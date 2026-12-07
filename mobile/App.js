import { useReducer, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { StyleSheet, Text, View } from 'react-native';
import BottomNav from './components/BottomNav';
import TruckManagementScreen from './screens/TruckManagementScreen';
import InventoryScreen from './screens/InventoryScreen';
import DishScreen, { INITIAL_DISHES } from './screens/DishScreen';
import RestockScreen from './screens/RestockScreen';
import OrderTrackingScreen from './screens/OrderTrackingScreen'
import { COLORS } from './theme';

// Kept here so inventory changes survive switching tabs
const INITIAL_ITEMS = [
  { id: 'onion', name: 'Onion', stock: 16, min: 10, unit: 'lbs', amount: 1 },
  { id: 'rice', name: 'Rice', stock: 8, min: 5, unit: 'bags', amount: 1 },
  { id: 'chicken', name: 'Chicken', stock: 20, min: 12, unit: 'lbs', amount: 5 },
  { id: 'tomato', name: 'Tomato', stock: 12, min: 8, unit: 'lbs', amount: 2 },
  { id: 'beef', name: 'Ground Beef', stock: 15, min: 5, unit: 'lbs', amount: 1 },
  { id: 'tortillas', name: 'Tortillas', stock: 100, min: 30, unit: 'each', amount: 10 },
  { id: 'cheese', name: 'Shredded Cheese', stock: 10, min: 3, unit: 'lbs', amount: 1 },
  { id: 'lettuce', name: 'Lettuce', stock: 8, min: 3, unit: 'heads', amount: 1 },
  { id: 'potatoes', name: 'Potatoes', stock: 30, min: 10, unit: 'lbs', amount: 2 },
  { id: 'buns', name: 'Burger Buns', stock: 60, min: 20, unit: 'each', amount: 5 },
  { id: 'oil', name: 'Cooking Oil', stock: 5, min: 2, unit: 'gal', amount: 1 },
  { id: 'beans', name: 'Black Beans', stock: 12, min: 4, unit: 'cans', amount: 1 },
  { id: 'peppers', name: 'Bell Peppers', stock: 20, min: 6, unit: 'each', amount: 2 },
  { id: 'sour-cream', name: 'Sour Cream', stock: 6, min: 2, unit: 'lbs', amount: 1 },
];

function inventoryReducer(state, action) {
  switch (action.type) {
    case 'UPDATE_ITEMS': {
      const items = typeof action.update === 'function' ? action.update(state.items) : action.update;
      return {...state, items};
    }
    case 'CREATE_ORDER': {
      return {...state, orders: [...state.orders, action.order],};
    }
    case 'CANCEL_ORDER': {
      const order = state.orders.find((entry) => entry.id === action.orderId);
      if (!order || order.status !== 'pending'){
        return state;
      }
      return {...state, orders: state.orders.map((entry) => entry.id === action.orderId ? {...entry, status: 'cancelled', completedAt: action.completedAt,} : entry),};
    }
    case 'RECEIVE_ORDER': {
      const order = state.orders.find((entry) => entry.id === action.orderId);
      if (!order || order.status !== 'pending') {
        return state;
      }

      const hasMissingItem = order.items.some((orderedItem) => !state.items.some((item) => item.id === orderedItem.id));

      if (hasMissingItem) {
        return state;
      }

      const items = state.items.map((item) => {
        const orderedItem = order.items.find((entry) => entry.id === item.id);
        return orderedItem ? {...item, stock: item.stock + orderedItem.quantity}:item;
      });

      const orders = state.orders.map((entry) =>
        entry.id === action.orderId ? { ...entry, status: 'received', completedAt: action.completedAt, } : entry
      );

      return { ...state, items, orders };
    }
    default:
      return state;
  }
}

function ComingSoon({ title }) {
  return (
    <View style={styles.placeholder}>
      <Text style={styles.placeholderTitle}>{title}</Text>
      <Text style={styles.placeholderText}>Coming soon</Text>
    </View>
  );
}

export default function App() {
  // Keep the exported font outside node_modules so manual hosting uploads include it.
  const [iconsLoaded, iconError] = useFonts({
    Feather: require('./assets/fonts/Feather.ttf'),
  });
  const [activeTab, setActiveTab] = useState('truck');
  const [inventoryState, dispatchInventory] = useReducer(inventoryReducer, {items: INITIAL_ITEMS, orders: [], });
  const {items, orders} = inventoryState; const setItems = (update) => {dispatchInventory({ type: 'UPDATE_ITEMS', update }); };
  const [dishes, setDishes] = useState(INITIAL_DISHES);
  const [contacts, setContacts] = useState([
    { id: 'employee-1', name: 'Employee 1', phone: '312-555-0101', email: 'employee1@example.com' },
    { id: 'employee-2', name: 'Employee 2', phone: '312-555-0102', email: 'employee2@example.com' },
  ]);
  const [vendors, setVendors] = useState([
    { id: 'vendor-1', name: 'Vendor 1', phone: '312-555-0111', email: 'vendor1@example.com' },
    { id: 'vendor-2', name: 'Vendor 2', phone: '312-555-0112', email: 'vendor2@example.com' },
  ]);

  const createOrder = ({ vendor, items: orderedItems, note = ''}) => {
    const order = {
      id:`order-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      vendor: {id: vendor.id, name: vendor.name, phone: vendor.phone, email: vendor.email},
      items: orderedItems.map((item) => ({id:item.id, name: item.name, unit: item.unit, quantity: item.quantity,})),
      note: note.trim(),
      status: 'pending',
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    dispatchInventory({type: 'CREATE_ORDER', order});
  };

  const cancelOrder = (orderId) => {dispatchInventory({ type: 'CANCEL_ORDER', orderId, completedAt: new Date().toISOString(),});};
  const receiveOrder = (orderId) => {dispatchInventory({ type: 'RECEIVE_ORDER', orderId, completedAt: new Date().toISOString(),});};

  if (!iconsLoaded && !iconError) {
    return <View style={styles.container}><Text>Loading...</Text></View>;
  }

  return (
    <View style={styles.container}>
      <StatusBar style="auto" />
      {activeTab === 'truck' && <TruckManagementScreen items={items} onViewRestock={() => setActiveTab('restock')} />}
      {activeTab === 'inventory' && <InventoryScreen items={items} setItems={setItems} onViewRestock={() => setActiveTab('restock')} />}
      {activeTab === 'dishes' && (
        <DishScreen
          items={items}
          setItems={setItems}
          dishes={dishes}
          setDishes={setDishes}
        />
      )}
      {activeTab === 'restock' && (
        <RestockScreen
          items={items}
          orders={orders}
          contacts={contacts}
          setContacts={setContacts}
          vendors={vendors}
          setVendors={setVendors}
          createOrder={createOrder}
          onViewInventory={() => setActiveTab('inventory')}
          onViewOrders={() => setActiveTab('orders')}
        />
      )}
      {activeTab === 'orders' && (
        <OrderTrackingScreen
          orders={orders}
          items={items}
          onCancelOrder={cancelOrder}
          onReceiveOrder={receiveOrder}
          onBack={() => setActiveTab('restock')}
        />
      )}
      <BottomNav activeTab={activeTab} onTabPress={setActiveTab} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  placeholder: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 60,
  },
  placeholderTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  placeholderText: {
    fontSize: 14,
    color: COLORS.secondaryText,
  },
});
