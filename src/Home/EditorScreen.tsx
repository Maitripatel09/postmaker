// import React, { useMemo, useRef, useState } from 'react';
// import {
//   View,
//   Text,
//   TextInput,
//   Pressable,
//   Image,
//   ScrollView,
//   StyleSheet,
//   Alert,
//   PanResponder,
//   Dimensions,
//   ActivityIndicator,
//   ImageSourcePropType,
// } from 'react-native';

// import { launchImageLibrary } from 'react-native-image-picker';
// import { captureRef } from 'react-native-view-shot';
// import { CameraRoll } from '@react-native-camera-roll/camera-roll';
// import Icon from '@react-native-vector-icons/ionicons';
// import { useSafeAreaInsets } from 'react-native-safe-area-context';
// import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
// import { useTheme, ThemeColors } from '../theme/ThemeContext';

// type TextLayer = {
//   id: string;
//   type: 'text';
//   text: string;
//   x: number;
//   y: number;
//   color: string;
//   fontSize: number;
// };

// type ImageLayer = {
//   id: string;
//   type: 'image';
//   uri: string;
//   x: number;
//   y: number;
//   width: number;
//   height: number;
// };

// type Layer = TextLayer | ImageLayer;

// type EditorProps = {
//   templateSource?: ImageSourcePropType;
//   onBack?: () => void;
// };

// const COLORS = [
//   '#FFFFFF',
//   '#000000',
//   '#FF3B30',
//   '#007AFF',
//   '#34C759',
//   '#FFD60A',
//   '#FF9500',
//   '#AF52DE',
//   '#00BCD4',
//   '#795548',
// ];

// const PURPLE = '#7C3AED';
// const SELECT_BLUE = '#1684FF';
// const BORDER_GREY = '#BBBBBB';

// const SCREEN_WIDTH = Dimensions.get('window').width;
// const CANVAS_WIDTH = SCREEN_WIDTH - 32;
// const CANVAS_HEIGHT = CANVAS_WIDTH * 1.25;

// function createStyles(c: ThemeColors, topInset: number, bottomInset: number) {
//   return StyleSheet.create({
//     screen: {
//       flex: 1,
//       backgroundColor: c.screen,
//       paddingTop: topInset + 12,
//     },
//     headerRow: {
//       flexDirection: 'row',
//       alignItems: 'center',
//       gap: 10,
//       paddingHorizontal: 16,
//       marginBottom: 12,
//     },
//     backButton: {
//       width: 38,
//       height: 38,
//       borderRadius: 12,
//       alignItems: 'center',
//       justifyContent: 'center',
//       backgroundColor: c.iconBg,
//     },
//     heading: {
//       fontSize: 23,
//       fontWeight: 'bold',
//       color: c.text,
//     },
//     toolbar: {
//       flexGrow: 0,
//       maxHeight: 52,
//       marginBottom: 12,
//     },
//     toolbarContent: {
//       paddingRight: 16,
//     },
//     button: {
//       backgroundColor: PURPLE,
//       paddingHorizontal: 14,
//       paddingVertical: 12,
//       borderRadius: 9,
//       marginLeft: 8,
//       justifyContent: 'center',
//     },
//     buttonText: {
//       color: '#FFFFFF',
//       fontWeight: '600',
//     },
//     canvasArea: {
//       alignItems: 'center',
//       paddingBottom: 12,
//     },
//     canvas: {
//       overflow: 'hidden',
//       position: 'relative',
//       elevation: 3,
//     },
//     layer: {
//       position: 'absolute',
//       padding: 3,
//     },
//     editorPanel: {
//       backgroundColor: c.iconBg,
//       padding: 12,
//       borderTopLeftRadius: 16,
//       borderTopRightRadius: 16,
//       gap: 10,
//     },
//     panelTitle: {
//       fontSize: 16,
//       fontWeight: 'bold',
//       color: c.text,
//     },
//     label: {
//       fontSize: 13,
//       fontWeight: '600',
//       color: c.subText,
//     },
//     textInput: {
//       borderWidth: 1,
//       borderColor: c.subText,
//       borderRadius: 8,
//       paddingHorizontal: 12,
//       paddingVertical: 9,
//       color: c.text,
//       backgroundColor: c.screen,
//     },
//     row: {
//       flexDirection: 'row',
//       alignItems: 'center',
//       gap: 12,
//     },
//     smallButton: {
//       backgroundColor: c.screen,
//       borderRadius: 8,
//       paddingHorizontal: 14,
//       paddingVertical: 10,
//     },
//     smallButtonText: {
//       color: c.text,
//     },
//     sizeText: {
//       color: c.text,
//       fontWeight: '600',
//     },
//     color: {
//       width: 30,
//       height: 30,
//       borderRadius: 15,
//       marginRight: 10,
//     },
//     deleteButton: {
//       backgroundColor: '#D92D42',
//       padding: 11,
//       borderRadius: 8,
//       alignItems: 'center',
//     },
//     exportButton: {
//       marginHorizontal: 12,
//       marginTop: 12,
//       marginBottom: 12 + bottomInset,
//       padding: 15,
//       backgroundColor: '#16834A',
//       borderRadius: 10,
//       alignItems: 'center',
//     },
//     disabledButton: {
//       opacity: 0.6,
//     },
//   });
// }

// export default function EditorScreen({ templateSource, onBack }: EditorProps) {
//   const insets = useSafeAreaInsets();
//   const tabBarHeight = useBottomTabBarHeight();
//   const { colors } = useTheme();

//   const styles = useMemo(
//     () => createStyles(colors, insets.top, tabBarHeight > 0 ? 0 : insets.bottom),
//     [colors, insets.top, insets.bottom, tabBarHeight],
//   );

//   const canvasRef = useRef<React.ElementRef<typeof View>>(null);

//   const [backgroundUri, setBackgroundUri] = useState<string | null>(() =>
//     templateSource
//       ? Image.resolveAssetSource(templateSource)?.uri ?? null
//       : null,
//   );
//   const [backgroundColor, setBackgroundColor] = useState('#FFFFFF');
//   const [layers, setLayers] = useState<Layer[]>([]);
//   const [selectedId, setSelectedId] = useState<string | null>(null);
//   const [saving, setSaving] = useState(false);

//   const selectedLayer = layers.find(layer => layer.id === selectedId);

//   // Update an existing text or image layer.
//   const updateLayer = (id: string, changes: Partial<Layer>) => {
//     setLayers(current =>
//       current.map(layer =>
//         layer.id === id ? ({ ...layer, ...changes } as Layer) : layer,
//       ),
//     );
//   };

//   // Pick a poster/background from the gallery.
//   const pickBackground = async () => {
//     try {
//       const result = await launchImageLibrary({
//         mediaType: 'photo',
//         selectionLimit: 1,
//       });

//       if (result.didCancel) return;

//       if (result.errorCode) {
//         Alert.alert('Gallery Error', result.errorMessage || result.errorCode);
//         return;
//       }

//       const uri = result.assets?.[0]?.uri;

//       if (typeof uri !== 'string' || uri.length === 0) {
//         Alert.alert('Invalid Image', 'Please select another image.');
//         return;
//       }

//       setBackgroundUri(uri);
//       setBackgroundColor('#FFFFFF');
//     } catch (error) {
//       console.error('Background picker error:', error);
//       Alert.alert('Error', 'Could not open the gallery.');
//     }
//   };

//   // Add another image/logo on top of the poster.
//   const addImage = async () => {
//     try {
//       const result = await launchImageLibrary({
//         mediaType: 'photo',
//         selectionLimit: 1,
//       });

//       if (result.didCancel) return;

//       if (result.errorCode) {
//         Alert.alert('Gallery Error', result.errorMessage || result.errorCode);
//         return;
//       }

//       const uri = result.assets?.[0]?.uri;

//       if (typeof uri !== 'string' || uri.length === 0) {
//         Alert.alert('Invalid Image', 'Please select another image.');
//         return;
//       }

//       const id = `image-${Date.now()}`;

//       const newLayer: ImageLayer = {
//         id,
//         type: 'image',
//         uri,
//         x: 25,
//         y: 100,
//         width: 110,
//         height: 110,
//       };

//       setLayers(current => [...current, newLayer]);
//       setSelectedId(id);
//     } catch (error) {
//       console.error('Add image error:', error);
//       Alert.alert('Error', 'Could not add the image.');
//     }
//   };

//   // Add a new editable text layer.
//   const addText = () => {
//     const id = `text-${Date.now()}`;

//     const newLayer: TextLayer = {
//       id,
//       type: 'text',
//       text: 'Edit your text',
//       x: 20,
//       y: 45,
//       color: '#000000',
//       fontSize: 24,
//     };

//     setLayers(current => [...current, newLayer]);
//     setSelectedId(id);
//   };

//   // Load a sample template with editable text.
//   const loadTemplate = () => {
//     setBackgroundUri(null);
//     setBackgroundColor('#102B50');

//     setLayers([
//       {
//         id: 'template-title',
//         type: 'text',
//         text: 'YOUR BUSINESS',
//         x: 20,
//         y: 65,
//         color: '#FFFFFF',
//         fontSize: 28,
//       },
//       {
//         id: 'template-subtitle',
//         type: 'text',
//         text: 'Grow Your Business With Us',
//         x: 20,
//         y: 120,
//         color: '#FFD60A',
//         fontSize: 17,
//       },
//       {
//         id: 'template-description',
//         type: 'text',
//         text: 'Add your offer and contact details.',
//         x: 20,
//         y: 185,
//         color: '#FFFFFF',
//         fontSize: 15,
//       },
//     ]);

//     setSelectedId('template-title');
//   };

//   // Change the background color.
//   const changeBackgroundColor = (color: string) => {
//     setBackgroundUri(null);
//     setBackgroundColor(color);
//   };

//   // Delete the currently selected layer.
//   const deleteSelected = () => {
//     if (!selectedId) return;

//     setLayers(current => current.filter(layer => layer.id !== selectedId));
//     setSelectedId(null);
//   };

//   // Export the canvas as PNG and save it to the phone gallery.
//   const savePoster = async () => {
//     if (saving) return;

//     if (!canvasRef.current) {
//       Alert.alert('Error', 'The poster canvas is not ready.');
//       return;
//     }

//     try {
//       setSaving(true);

//       const uri = await captureRef(canvasRef, {
//         format: 'png',
//         quality: 1,
//         result: 'tmpfile',
//       });

//       const savedAsset = await CameraRoll.saveAsset(uri, {
//         type: 'photo',
//       });

//       if (!savedAsset) {
//         throw new Error('The image could not be saved.');
//       }

//       Alert.alert('Success', 'Poster saved to your gallery.');
//     } catch (error) {
//       console.error('Export error:', error);

//       Alert.alert(
//         'Export Failed',
//         'Could not save the poster. Check CameraRoll setup and permissions.',
//       );
//     } finally {
//       setSaving(false);
//     }
//   };

//   // Render an editable, draggable text or image layer.
//   const renderLayer = (layer: Layer) => {
//     let startX = layer.x;
//     let startY = layer.y;

//     const panResponder = PanResponder.create({
//       onStartShouldSetPanResponder: () => true,
//       onMoveShouldSetPanResponder: (_, gesture) =>
//         Math.abs(gesture.dx) > 2 || Math.abs(gesture.dy) > 2,

//       onPanResponderGrant: () => {
//         startX = layer.x;
//         startY = layer.y;
//         setSelectedId(layer.id);
//       },

//       onPanResponderMove: (_, gesture) => {
//         const layerWidth = layer.type === 'image' ? layer.width : 35;
//         const layerHeight = layer.type === 'image' ? layer.height : 35;

//         const maxX = Math.max(0, CANVAS_WIDTH - layerWidth);
//         const maxY = Math.max(0, CANVAS_HEIGHT - layerHeight);

//         updateLayer(layer.id, {
//           x: Math.max(0, Math.min(maxX, startX + gesture.dx)),
//           y: Math.max(0, Math.min(maxY, startY + gesture.dy)),
//         });
//       },

//       onPanResponderTerminationRequest: () => false,
//     });

//     return (
//       <View
//         key={layer.id}
//         {...panResponder.panHandlers}
//         style={[
//           styles.layer,
//           {
//             left: layer.x,
//             top: layer.y,
//             borderWidth: selectedId === layer.id ? 1 : 0,
//             borderColor: SELECT_BLUE,
//           },
//         ]}
//       >
//         {layer.type === 'text' ? (
//           <Text
//             style={{
//               color: layer.color,
//               fontSize: layer.fontSize,
//               fontWeight: 'bold',
//             }}
//           >
//             {layer.text}
//           </Text>
//         ) : typeof layer.uri === 'string' && layer.uri.length > 0 ? (
//           <Image
//             source={{ uri: layer.uri }}
//             resizeMode="contain"
//             style={{
//               width: layer.width,
//               height: layer.height,
//             }}
//           />
//         ) : null}
//       </View>
//     );
//   };

//   return (
//     <View style={styles.screen}>
//       <View style={styles.headerRow}>
//         {onBack && (
//           <Pressable
//             onPress={onBack}
//             style={styles.backButton}
//             accessibilityRole="button"
//             accessibilityLabel="Go back"
//           >
//             <Icon name="chevron-back" size={22} color={colors.text} />
//           </Pressable>
//         )}
//         <Text style={styles.heading}>DigitalPost Editor</Text>
//       </View>

//       {/* Top toolbar */}
//       <ScrollView
//         horizontal
//         showsHorizontalScrollIndicator={false}
//         style={styles.toolbar}
//         contentContainerStyle={styles.toolbarContent}
//         keyboardShouldPersistTaps="handled"
//       >
//         <Pressable style={styles.button} onPress={pickBackground}>
//           <Text style={styles.buttonText}>Upload Poster</Text>
//         </Pressable>

//         <Pressable style={styles.button} onPress={loadTemplate}>
//           <Text style={styles.buttonText}>Template</Text>
//         </Pressable>

//         <Pressable style={styles.button} onPress={addText}>
//           <Text style={styles.buttonText}>+ Text</Text>
//         </Pressable>

//         <Pressable style={styles.button} onPress={addImage}>
//           <Text style={styles.buttonText}>+ Image</Text>
//         </Pressable>
//       </ScrollView>

//       {/* Editable poster canvas */}
//       <ScrollView
//         contentContainerStyle={styles.canvasArea}
//         keyboardShouldPersistTaps="handled"
//         nestedScrollEnabled
//       >
//         <View
//           ref={canvasRef}
//           collapsable={false}
//           style={[
//             styles.canvas,
//             {
//               width: CANVAS_WIDTH,
//               height: CANVAS_HEIGHT,
//               backgroundColor,
//             },
//           ]}
//         >
//           {typeof backgroundUri === 'string' && backgroundUri.length > 0 && (
//             <Image
//               source={{ uri: backgroundUri }}
//               resizeMode="stretch"
//               style={StyleSheet.absoluteFill}
//             />
//           )}

//           {layers.map(renderLayer)}
//         </View>
//       </ScrollView>

//       {/* Selected element editing panel */}
//       {selectedLayer && (
//         <View style={styles.editorPanel}>
//           <Text style={styles.panelTitle}>Edit Selected Element</Text>

//           {selectedLayer.type === 'text' && (
//             <>
//               <TextInput
//                 value={selectedLayer.text}
//                 onChangeText={text => updateLayer(selectedLayer.id, { text })}
//                 placeholder="Enter your text"
//                 placeholderTextColor={colors.subText}
//                 style={styles.textInput}
//               />

//               <View style={styles.row}>
//                 <Pressable
//                   style={styles.smallButton}
//                   onPress={() =>
//                     updateLayer(selectedLayer.id, {
//                       fontSize: Math.max(8, selectedLayer.fontSize - 2),
//                     })
//                   }
//                 >
//                   <Text style={styles.smallButtonText}>A−</Text>
//                 </Pressable>

//                 <Text style={styles.sizeText}>{selectedLayer.fontSize}px</Text>

//                 <Pressable
//                   style={styles.smallButton}
//                   onPress={() =>
//                     updateLayer(selectedLayer.id, {
//                       fontSize: Math.min(64, selectedLayer.fontSize + 2),
//                     })
//                   }
//                 >
//                   <Text style={styles.smallButtonText}>A+</Text>
//                 </Pressable>
//               </View>

//               <Text style={styles.label}>Text Color</Text>

//               <ScrollView horizontal keyboardShouldPersistTaps="handled">
//                 {COLORS.map(color => (
//                   <Pressable
//                     key={color}
//                     onPress={() => updateLayer(selectedLayer.id, { color })}
//                     style={[
//                       styles.color,
//                       {
//                         backgroundColor: color,
//                         borderWidth: selectedLayer.color === color ? 3 : 1,
//                         borderColor:
//                           selectedLayer.color === color
//                             ? SELECT_BLUE
//                             : BORDER_GREY,
//                       },
//                     ]}
//                   />
//                 ))}
//               </ScrollView>
//             </>
//           )}

//           {selectedLayer.type === 'image' && (
//             <>
//               <Text style={styles.label}>Image Size</Text>

//               <View style={styles.row}>
//                 <Pressable
//                   style={styles.smallButton}
//                   onPress={() =>
//                     updateLayer(selectedLayer.id, {
//                       width: Math.max(30, selectedLayer.width - 10),
//                       height: Math.max(30, selectedLayer.height - 10),
//                     })
//                   }
//                 >
//                   <Text style={styles.smallButtonText}>− Size</Text>
//                 </Pressable>

//                 <Pressable
//                   style={styles.smallButton}
//                   onPress={() =>
//                     updateLayer(selectedLayer.id, {
//                       width: Math.min(240, selectedLayer.width + 10),
//                       height: Math.min(240, selectedLayer.height + 10),
//                     })
//                   }
//                 >
//                   <Text style={styles.smallButtonText}>+ Size</Text>
//                 </Pressable>
//               </View>
//             </>
//           )}

//           <Text style={styles.label}>Background Color</Text>

//           <ScrollView horizontal keyboardShouldPersistTaps="handled">
//             {COLORS.map(color => (
//               <Pressable
//                 key={`background-${color}`}
//                 onPress={() => changeBackgroundColor(color)}
//                 style={[
//                   styles.color,
//                   {
//                     backgroundColor: color,
//                     borderWidth:
//                       backgroundColor === color && !backgroundUri ? 3 : 1,
//                     borderColor:
//                       backgroundColor === color && !backgroundUri
//                         ? SELECT_BLUE
//                         : BORDER_GREY,
//                   },
//                 ]}
//               />
//             ))}
//           </ScrollView>

//           <Pressable style={styles.deleteButton} onPress={deleteSelected}>
//             <Text style={styles.buttonText}>Delete Element</Text>
//           </Pressable>
//         </View>
//       )}

//       {/* Save poster */}
//       <Pressable
//         style={[styles.exportButton, saving && styles.disabledButton]}
//         onPress={savePoster}
//         disabled={saving}
//       >
//         {saving ? (
//           <ActivityIndicator color="#FFFFFF" />
//         ) : (
//           <Text style={styles.buttonText}>Export PNG to Gallery</Text>
//         )}
//       </Pressable>
//     </View>
//   );
// }