import { useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View,} from 'react-native';
import { COLORS } from '../theme'
import { ActivityIndicator, TouchableOpacity as Pressable } from 'react-native';

export default function OrderTrackingScreen({ orders, items, onCancelOrder, onReceiveOrder, onBack,}) {
    const [selectedId, setSelectedId] = useState(null);
    const [confirmation, setConfirmation] = useState(null);
    const [error, setError] = useState('');
    const[toast,setToast] = useState('');
    // hide the toast after 2 seconds
    useEffect(() => {
      if(!toast)return;
      const timer = setTimeout(() => setToast(''),2000);
      return () => clearTimeout(timer);
    },[toast]);
    const[loading,setLoading] = useState('');
    // spin the button for a bit, then actually do the thing
    const load = (name,action) => {
      if(loading)return;
      setLoading(name);
      setTimeout(() => {setLoading('');action();},600);
    };
    const pendingOrders = orders.filter((order) => order.status === 'pending');
    const selected = orders.find((order) => order.id === selectedId);

    const openOrder = (order) => {
        setSelectedId(order.id);
        setConfirmation(null);
        setError('');
    };

    const closeOrder = () => {
        setSelectedId(null);
        setConfirmation(null);
        setError('');
    };

    const confirmAction = () => {
        if (!selected || selected.status !== 'pending') {
            setError('This is not a pending order.');
            return;
        }

        if (confirmation === 'receive') {
            const missingItems = [];

            for (const orderedItem of selected.items) {
                const exists = items.find(item => item.id === orderedItem.id);

                if (!exists) {
                    missingItems.push(orderedItem);
                }
            }

            if (missingItems.length > 0) {
                const missingNames = missingItems.map(item => item.name);
                setError('Missing ingredients: ' + missingNames.join(', '));
                setConfirmation(null);
                return;
            }

            onReceiveOrder(selected.id);
            setToast('Order received, inventory updated');
        } else if (confirmation === 'cancel') {
            onCancelOrder(selected.id);
            setToast('Order cancelled');
        }

        closeOrder();
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Orders</Text>
                <Pressable
                    onPress={onBack}
                    accessibilityRole="button"
                    accessibilityLabel="Back to Restock List"
                >
                    <Text style={styles.link}>Back</Text>
                </Pressable>
            </View>

            <ScrollView contentContainerStyle = {styles.list}>
                {pendingOrders.length === 0 ? (<Text style={styles.muted}>No pending orders.</Text>) : (pendingOrders.map((order) => (
                    <Pressable
                        key={order.id}
                        style={styles.card}
                        onPress={() => openOrder(order)}
                        accessibilityRole = "button"
                        accessibilityLabel = {`View order from ${order.vendor.name}`}
                    >
                        <Text style={styles.name}>{order.vendor.name}</Text>
                        <Text style={styles.detail}>Ordered: {new Date(order.createdAt).toLocaleString()}</Text>
                        <Text style={styles.detail}>Ingredients: {order.items.length}</Text>
                        <Text style={styles.link}>View details</Text>
                    </Pressable>
                )))}
            </ScrollView>
            {toast !== ''&&<Text style={styles.toast}>{toast}</Text>}

            <Modal
                visible={selectedId !== null}
                transparent
                animationType="fade"
                onRequestClose={closeOrder}
            >
                <View style={styles.overlay}>
                    <View style={styles.modal}>
                        <View style={styles.header}>
                            <Text style={styles.heading}>Order details</Text>
                            <Pressable
                                onPress={closeOrder}
                                accessibilityRole='button'
                                accessibilityLabel='Close Order Details'
                            >
                                <Text style={styles.link}>Close</Text>
                            </Pressable>
                        </View>

                        {selected && (
                            <ScrollView>
                                <Text style={styles.name}>{selected.vendor.name}</Text>
                                <Text style={styles.detail}>Ordered: {new Date(selected.createdAt).toLocaleString()}</Text>
                                <Text style={styles.detail}>Status: {selected.status}</Text>
                                <Text style={styles.sectionTitle}>Items</Text>
                                {selected.items.map((item) => (
                                    <Text key={item.id} style={styles.detail}>{item.name}: {item.quantity} {item.unit}</Text>
                                ))}

                                {selected.note && (
                                    <>
                                        <Text style={styles.sectionTitle}>Note</Text>
                                        <Text style={styles.detail}>{selected.note}</Text>
                                    </>
                                )}

                                {error !== '' && (
                                    <Text style={styles.error} accessibilityLiveRegion="polite">
                                        {error}
                                    </Text>
                                )}

                                {selected.status === 'pending' && (confirmation ? (
                                    <>
                                        <Text style={styles.sectionTitle}> {confirmation === 'receive' ? 'Mark this order as received and add its items to inventory?' : 'Cancel this order?'}</Text>
                                        <View style={styles.actions}>
                                            <Pressable
                                                style={styles.outlineButton}
                                                onPress={() => setConfirmation(null)}
                                                accessibilityRole="button"
                                            >
                                                <Text>Go Back</Text>
                                            </Pressable>
                                            <Pressable
                                                style={styles.primaryButton}
                                                onPress={() => load('confirm',confirmAction)}
                                                accessibilityRole="button"
                                            >
                                                {loading === 'confirm' ? <ActivityIndicator color="white"/> : <Text style={styles.buttonText}>{confirmation === 'receive' ? 'Confirm Received' : 'Confirm Cancellation'}</Text>}
                                            </Pressable>
                                        </View>
                                    </>) : (
                                        <View style={styles.actions}>
                                        <Pressable
                                            style={styles.outlineButton}
                                            onPress={() => {setError(''); setConfirmation('cancel');}}
                                            accessibilityRole="button"
                                        >
                                            <Text style={styles.error}>Cancel Order</Text>
                                        </Pressable>
                                        <Pressable
                                            style={styles.primaryButton}
                                            onPress={() => {setError(''); setConfirmation('receive');}}
                                            accessibilityRole="button"
                                        >
                                            <Text style={styles.buttonText}>Mark Received</Text>
                                        </Pressable>
                                    </View>)
                                )}
                            </ScrollView>
                        )}
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: 20,
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 20,
  },
  title: { fontSize: 26, fontWeight: '700', color: COLORS.text },
  heading: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  list: { paddingBottom: 120 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  name: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  detail: { fontSize: 14, color: COLORS.text, marginTop: 8 },
  muted: { fontSize: 14, color: COLORS.secondaryText },
  link: { color: COLORS.primary, fontWeight: '600', marginTop: 8 },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 18,
    marginBottom: 4,
  },
  error: { color: COLORS.lowStock, marginTop: 10 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 20 },
  primaryButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    padding: 12,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 12,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: COLORS.surface, fontWeight: '600' },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 28,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  modal: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '85%',
    alignSelf: 'center',
    padding: 16,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
  },
  toast:{position:'absolute',bottom:110,alignSelf:'center',backgroundColor:'#1F2937',color:'white',fontWeight:'600',paddingVertical:10,paddingHorizontal:16,borderRadius:20,overflow:'hidden'},
});
