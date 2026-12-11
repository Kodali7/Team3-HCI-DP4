import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View, ScrollView, Modal, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { Feather } from '@react-native-vector-icons/feather';
import { COLORS } from '../theme';
import { ActivityIndicator, TouchableOpacity as Pressable } from 'react-native';
import UnitDropdown from '../components/UnitDropdown';

export default function InventoryScreen({ items, setItems, restock = false, onViewRestock }) {
  const [stockNotice, setStockNotice] = useState(null);
  const [editing, setEditing] = useState(null);
  const [stockInput, setStockInput] = useState('');
  const [minInput, setMinInput] = useState('');
  const [error, setError] = useState('');
  const visibleItems = restock ? items.filter((item) => item.stock < item.min) : items;
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUnit, setNewUnit] = useState('');
  const [newStock, setNewStock] = useState('');
  const [newMin, setNewMin] = useState('');
  const [addError, setAddError] = useState('');
  const[loading,setLoading] = useState('');
  // spin the button for a bit, then actually do the thing
  const load = (name,action) => {
    if(loading)return;
    setLoading(name);
    setTimeout(() => {setLoading('');action();},600);
  };

  useEffect(() => {
    if (!stockNotice) return;

    const duration = stockNotice.low ? 6000 : 4000;

    const timer = setTimeout(() => setStockNotice(null), duration);
    return () => clearTimeout(timer);
  }, [stockNotice]);
  const updateItem = (id, changes) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...changes } : item)));
  };

  const showStockChange = (item, stock, min) => {
    if (stock < min && item.stock >= item.min) {
      setStockNotice({ text: `${item.name} was added to the Restock List`, low: true });
    }
  };

  const changeStock = (item, direction) => {
    if (direction < 0 && item.amount > item.stock) return;

    const stock = Math.max(0, item.stock + direction * item.amount);
    const action = direction > 0 ? 'Added' : 'Used';

    updateItem(item.id, { stock });
    const low = item.stock >= item.min && stock < item.min;

    setStockNotice({
      low,
      type: direction > 0 ? 'add': 'use',
      text: `${action} ${item.amount} ${item.unit} of ${item.name}. ` +
        `Current stock: ${stock} ${item.unit}.`,
    });
  };

  const openEditor = (item) => {
    setEditing(item);
    setStockInput(String(item.stock));
    setMinInput(String(item.min));
    setError('');
  };

  const saveItem = () => {
    const stock = Number(stockInput);
    const min = Number(minInput);
    if (!stockInput.trim() || !minInput.trim() ||
        !Number.isFinite(stock) || !Number.isFinite(min) || stock < 0 || min < 0) {
      setError('Enter a valid quantity of zero or more.');
      return;
    }
    updateItem(editing.id, { stock, min });
    setStockNotice({ text: `${editing.name} updated`, low: false });
    showStockChange(editing, stock, min);
    setEditing(null);
  };

  const openAddForm = () => {
    setNewName('');
    setNewUnit('');
    setNewStock('');
    setNewMin('');
    setAddError('');
    setAdding(true);
  };

  const addIngredient = () => {
    const name = newName.trim();
    const unit = newUnit.trim();
    const stockText = newStock.trim();
    const minText = newMin.trim();
    const stock = Number(stockText);
    const min = Number(minText);

    if (!name || !unit) {
      setAddError('Enter an ingredient name and unit.');
      return;
    }

    if (
      !stockText ||
      !minText ||
      !Number.isFinite(stock) ||
      !Number.isFinite(min) ||
      stock < 0 ||
      min < 0
    ) {
      setAddError('Stock and minimum level must be numbers of zero or more.');
      return;
    }

    const duplicate = items.some(
      (item) => item.name.trim().toLowerCase() === name.toLowerCase()
    );

    if (duplicate) {
      setAddError('This ingredient already exists.');
      return;
    }

    const ingredient = {
      id: `ingredient-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name,
      unit,
      stock,
      min,
      amount: 1,
    };

    setItems((prev) => [...prev, ingredient]);
    setAdding(false);
    setStockNotice({ text: `${name} added to inventory`, low: false });

    if (stock < min) {
      setStockNotice({ text: `${name} was added to the Restock List`, low: true });
    }
  };

  const confirmDeleteIngredient = () => {
    if (!editing) return;

    const ingredient = editing;

    Alert.alert(
      `Delete ${ingredient.name}?`,
      'This will remove the ingredient from your inventory.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            setItems((prev) =>
              prev.filter((item) => item.id !== ingredient.id)
            );
            setEditing(null);
            setStockNotice({ text: `${ingredient.name} deleted`, low: false });
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Text style={[styles.title, { marginBottom: 0, flex: 1 }]}>
          {restock ? 'Restock List' : 'Inventory'}
        </Text>

        {!restock && (
          <Pressable
            style={styles.newIngredientButton}
            onPress={openAddForm}
            accessibilityRole="button"
            accessibilityLabel="Add ingredient"
          >
            <Feather name="plus" size={16} color={COLORS.surface} />
            <Text style={styles.saveLabel}>Add Ingredient</Text>
          </Pressable>
        )}
      </View>
      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {restock && visibleItems.length === 0 && (
          <Text style={styles.emptyText}>All ingredients meet their minimum stock levels.</Text>
        )}
        {visibleItems.map((item) => {
          const low = item.stock < item.min;
          return (
            <View key={item.id} style={[styles.card, low && styles.cardLow]}>
              <View style={styles.cardTop}>
                <View style={styles.info}>
                  <Text style={[styles.name, low && styles.lowText]}>
                    {item.name}{low ? '  (LOW)' : ''}
                  </Text>
                  <Text style={styles.detail}>current stock: {item.stock} {item.unit}</Text>
                  <Text style={styles.detail}>minimum stock: {item.min} {item.unit}</Text>
                </View>
                <Pressable style={styles.dots} onPress={() => openEditor(item)} accessibilityLabel={`Edit ${item.name}`}>
                  <Feather name="edit-2" size={18} color={COLORS.text} />
                </Pressable>
              </View>

              <View style={styles.cardBottom}>
                <View style={styles.stepper}>
                  <Pressable
                    style={styles.stepButton}
                    onPress={() => updateItem(item.id, { amount: Math.max(1, item.amount - 1) })}
                    disabled={item.amount <= 1}
                    accessibilityRole="button"
                    accessibilityLabel={`Decrease selected quantity for ${item.name}`}
                  >
                    <Text style={styles.stepSymbol}>-</Text>
                  </Pressable>
                  <Text style={styles.amount}>{item.amount}</Text>
                  <Pressable
                    style={styles.stepButton}
                    onPress={() => updateItem(item.id, { amount: item.amount + 1 })}
                    accessibilityRole="button"
                    accessibilityLabel={`Increase selected quantity for ${item.name}`}
                  >
                    <Text style={styles.stepSymbol}>+</Text>
                  </Pressable>
                </View>
                <View style={styles.stockActions}>
                  <Pressable style={styles.addButton} onPress={() => changeStock(item, 1)}
                    accessibilityRole="button"
                    accessibilityLabel={`Add ${item.amount} ${item.unit} of ${item.name}`}>
                    <Text style={styles.saveLabel}>+ Add stock</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.useButton, item.amount > item.stock && styles.disabledButton]}
                    onPress={() => changeStock(item, -1)}
                    disabled={item.amount > item.stock}
                    accessibilityRole="button"
                    accessibilityLabel={`Use ${item.amount} ${item.unit} of ${item.name}`}>
                    <Text style={styles.useLabel}>− Use stock</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>
      {stockNotice && (
        <View style={[styles.stockNotice, stockNotice.type === 'add' && styles.addNotice, stockNotice.type === 'use' && styles.useNotice, stockNotice.low && styles.lowNotice]} pointerEvents="box-none">
          <Feather name={stockNotice.low ? 'alert-circle' : 'check-circle'} size={18} color={COLORS.surface} />
          <Text style={styles.stockNoticeText} accessibilityLiveRegion="polite">
            {stockNotice.text}
          </Text>
          {stockNotice.low && onViewRestock && (
            <Pressable onPress={onViewRestock} accessibilityRole="button">
              <Text style={styles.restockLink}>View Restock List</Text>
            </Pressable>
          )}
        </View>
      )}
      <Modal visible={adding} transparent animationType="fade" onRequestClose={() => setAdding(false)}>
        <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[styles.modal, styles.formModal]}>
            <View style={styles.modalHeader}>
              <Text style={styles.name}>Add Ingredient</Text>
              <Pressable onPress={() => setAdding(false)} accessibilityRole="button"
                accessibilityLabel="Close add ingredient form" hitSlop={10}>
                <Feather name="x" size={20} color={COLORS.text} />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.inputLabel}>Name:</Text>
              <TextInput style={styles.input} value={newName} onChangeText={setNewName}
                accessibilityLabel="Ingredient name" maxLength={80} />
              <Text style={styles.inputLabel}>Unit:</Text>
              <UnitDropdown value={newUnit} onChange={setNewUnit}/>
              <Text style={styles.inputLabel}>Current Stock:</Text>
              <TextInput style={styles.input} value={newStock} onChangeText={setNewStock}
                keyboardType="decimal-pad" accessibilityLabel="Current stock" />
              <Text style={styles.inputLabel}>Minimum Level:</Text>
              <TextInput style={styles.input} value={newMin} onChangeText={setNewMin}
                keyboardType="decimal-pad" accessibilityLabel="Minimum level" />
              {addError ? <Text style={styles.lowText} accessibilityLiveRegion="polite">{addError}</Text> : null}
              <View style={styles.modalActions}>
                <Pressable style={styles.cancelButton} onPress={() => setAdding(false)} accessibilityRole="button">
                  <Text style={styles.detail}>Cancel</Text>
                </Pressable>
                <Pressable style={styles.saveButton} onPress={() => load('add',addIngredient)} accessibilityRole="button">
                  {loading === 'add' ? <ActivityIndicator color="white"/> : <Text style={styles.saveLabel}>Add Ingredient</Text>}
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      <Modal visible={editing !== null} transparent animationType="fade" onRequestClose={() => setEditing(null)}>
        <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.name}>{editing?.name}</Text>
              <Pressable onPress={() => setEditing(null)} accessibilityLabel="Close editor" hitSlop={10}>
                <Feather name="x" size={20} color={COLORS.text} />
              </Pressable>
            </View>
            <Text style={styles.inputLabel}>Minimum Level:</Text>
            <TextInput style={styles.input} value={minInput} onChangeText={setMinInput}
              keyboardType="decimal-pad" accessibilityLabel="Minimum level" />
            <Text style={styles.inputLabel}>Current Stock:</Text>
            <TextInput style={styles.input} value={stockInput} onChangeText={setStockInput}
              keyboardType="decimal-pad" accessibilityLabel="Current stock" />
            {error ? <Text style={styles.lowText} accessibilityLiveRegion="polite">{error}</Text> : null}
            <View style={styles.modalActions}>
              <Pressable style={styles.deleteButton} onPress={confirmDeleteIngredient} accessibilityRole="button">
                <Text style={styles.lowText}>Delete</Text>
              </Pressable>
              <Pressable style={styles.saveButton} onPress={() => load('save',saveItem)}>
                {loading === 'save' ? <ActivityIndicator color="white"/> : <Text style={styles.saveLabel}>Save</Text>}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 22,
  },
  newIngredientButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 44,
  },
  formModal: {
    maxHeight: '85%',
  },
  cancelButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: 20,
    paddingTop: 60,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 22,
  },
  list: {
    paddingBottom: 120,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    boxShadow: '0px 3px 6px rgba(0, 0, 0, 0.08)',
  },
  cardLow: {
    backgroundColor: COLORS.lowStockTint,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  image: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 2,
  },
  lowText: {
    color: COLORS.lowStock,
  },
  detail: {
    fontSize: 12,
    color: COLORS.text,
  },
  dots: {
    alignSelf: 'flex-start',
    padding: 4,
  },
  stockNotice: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: 60,
    zIndex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#1F2937',
  },
  addNotice: {
    backgroundColor: '#5ec686',
  },
  useNotice: {
    backgroundColor: '#a64545',
  },
  lowNotice: {
    backgroundColor: '#991B1B',
  },
  stockNoticeText: {
    flex: 1,
    color: COLORS.surface,
    fontWeight: '600',
  },
  restockLink: {
    color: COLORS.surface,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
  },
  stockActions: {
    flexDirection: 'row',
    gap: 8,
  },
  addButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    paddingHorizontal: 16,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  useButton: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 8,
    paddingHorizontal: 16,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  useLabel: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.4,
  },
  stepButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepSymbol: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.text,
  },
  amount: {
    minWidth: 36,
    textAlign: 'center',
    fontSize: 16,
    color: COLORS.text,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: COLORS.border,
    lineHeight: 40,
  },
  emptyText: {
    fontSize: 15,
    color: COLORS.secondaryText,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    justifyContent: 'center',
    padding: 28,
  },
  modal: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 10,
    color: COLORS.text,
    marginBottom: 14,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  deleteButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.lowStock,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  saveButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  saveLabel: {
    color: COLORS.surface,
    fontWeight: '600',
  },
});
