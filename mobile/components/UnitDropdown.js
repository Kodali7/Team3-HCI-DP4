import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@react-native-vector-icons/feather';
import { COLORS } from '../theme';

const UNITS = ['lbs','oz','kg','g','gal','qt','L','cans','bags','boxes','each','heads','bunches'];

// tap to open the list, tap a unit to pick it
export default function UnitDropdown({value,onChange}){
  const[open,setOpen] = useState(false);

  return(
    <View style= {styles.wrap}>
      <TouchableOpacity style= {styles.field} onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityLabel="Ingredient unit">
        <Text style={{color:value ? COLORS.text : COLORS.secondaryText}}>{value||'Select a unit'}</Text>
        <Feather name={open ? 'chevron-up' : 'chevron-down'} size={18} color={COLORS.text}/>
      </TouchableOpacity>
      {open&&(
        <ScrollView style= {styles.menu} nestedScrollEnabled>
          {UNITS.map((unit) => (
            <TouchableOpacity key= {unit} style={styles.option} onPress={() => {onChange(unit);setOpen(false);}} accessibilityRole="button">
              <Text>{unit}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap:{marginBottom:14},
  field:{flexDirection:'row', justifyContent:'space-between', alignItems:'center', borderWidth:1, borderColor:COLORS.border,borderRadius:8,padding:10,minHeight:44},
  menu:{ maxHeight:200, marginTop:4, borderWidth:1,borderColor:COLORS.border,borderRadius:8},
  option:{padding:12},
});
