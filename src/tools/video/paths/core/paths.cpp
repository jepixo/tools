// Where one can walk: triangles go in, flat pieces of ground that touch one another come out.
// The steps and their order are those of Godot 4.8 (modules/navigation_3d/3d/nav_mesh_generator_3d.cpp, MIT), which uses Recast (zlib).
#include "Recast.h"
#include <cmath>
#include <cstdlib>
#define OUT extern "C" __attribute__((used, visibility("default")))
static float *V; static int *T, *R; static int RN;
OUT void *room(int floats, int ints) { free(V); free(T); V = (float *)malloc(floats * 4 + 4); T = (int *)malloc(ints * 4 + 4); static int at[2]; at[0] = (int)(size_t)V; at[1] = (int)(size_t)T; return at; }
// Gives 0, or a list: how many corners, how many pieces, corners a piece has at most, lowest corner and sizes as floats, then the corners and pieces.
OUT int *bake(int nv, int nt, float cs, float ch, float high, float wide, float climb, float slope) {
	rcContext ctx(false); rcConfig c{}; c.cs = cs; c.ch = ch; c.walkableSlopeAngle = slope; c.walkableHeight = (int)ceilf(high / ch); c.walkableClimb = (int)floorf(climb / ch); c.walkableRadius = (int)ceilf(wide / cs);
	c.maxEdgeLen = (int)(12.f / cs); c.maxSimplificationError = 1.3f; c.minRegionArea = 8; c.mergeRegionArea = 400; c.maxVertsPerPoly = 6; rcCalcBounds(V, nv, c.bmin, c.bmax); c.bmax[1] += high; rcCalcGridSize(c.bmin, c.bmax, c.cs, &c.width, &c.height);
	rcHeightfield *hf = rcAllocHeightfield(); rcCompactHeightfield *chf = nullptr; rcContourSet *cset = nullptr; rcPolyMesh *pm = nullptr; unsigned char *areas = (unsigned char *)calloc(nt + 1, 1); int *out = nullptr;
	do {
		if (!rcCreateHeightfield(&ctx, *hf, c.width, c.height, c.bmin, c.bmax, c.cs, c.ch)) break;
		rcMarkWalkableTriangles(&ctx, c.walkableSlopeAngle, V, nv, T, nt, areas); if (!rcRasterizeTriangles(&ctx, V, nv, T, areas, nt, *hf, c.walkableClimb)) break;
		rcFilterLowHangingWalkableObstacles(&ctx, c.walkableClimb, *hf); rcFilterLedgeSpans(&ctx, c.walkableHeight, c.walkableClimb, *hf); rcFilterWalkableLowHeightSpans(&ctx, c.walkableHeight, *hf);
		chf = rcAllocCompactHeightfield(); if (!rcBuildCompactHeightfield(&ctx, c.walkableHeight, c.walkableClimb, *hf, *chf)) break; rcFreeHeightField(hf); hf = nullptr;
		if (!rcErodeWalkableArea(&ctx, c.walkableRadius, *chf) || !rcBuildDistanceField(&ctx, *chf) || !rcBuildRegions(&ctx, *chf, 0, c.minRegionArea, c.mergeRegionArea)) break;
		cset = rcAllocContourSet(); if (!rcBuildContours(&ctx, *chf, c.maxSimplificationError, c.maxEdgeLen, *cset)) break; pm = rcAllocPolyMesh(); if (!rcBuildPolyMesh(&ctx, *cset, c.maxVertsPerPoly, *pm)) break;
		RN = 8 + pm->nverts * 3 + pm->npolys * pm->nvp; free(R); R = (int *)malloc(RN * 4); int *o = R; *o++ = pm->nverts; *o++ = pm->npolys; *o++ = pm->nvp; float *f = (float *)o; for (int i = 0; i < 3; i++) f[i] = pm->bmin[i]; f[3] = pm->cs; f[4] = pm->ch; o += 5;
		for (int i = 0; i < pm->nverts * 3; i++) *o++ = pm->verts[i]; for (int i = 0; i < pm->npolys; i++) for (int j = 0; j < pm->nvp; j++) { int k = pm->polys[i * pm->nvp * 2 + j]; *o++ = k == RC_MESH_NULL_IDX ? -1 : k; } out = R;
	} while (false);
	if (hf) rcFreeHeightField(hf); if (chf) rcFreeCompactHeightfield(chf); if (cset) rcFreeContourSet(cset); if (pm) rcFreePolyMesh(pm); free(areas); return out;
}
